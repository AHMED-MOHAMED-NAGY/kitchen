using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Kitchen.Api.Data;
using Kitchen.Api.Hubs;
using Kitchen.Api.Models;
using Kitchen.Api.Security;
using Kitchen.Api.Services;
using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace Kitchen.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class OrdersController : ControllerBase
    {
        private readonly KitchenDbContext _context;
        private readonly IHubContext<KitchenAlarmHub> _hubContext;
        private readonly IWhatsAppBotService _whatsAppBot;
        private readonly IPaymentGateway _paymentGateway;

        public OrdersController(
            KitchenDbContext context,
            IHubContext<KitchenAlarmHub> hubContext,
            IWhatsAppBotService whatsAppBot,
            IPaymentGateway paymentGateway)
        {
            _context = context;
            _hubContext = hubContext;
            _whatsAppBot = whatsAppBot;
            _paymentGateway = paymentGateway;
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> CreateOrder([FromBody] CreateOrderRequest request)
        {
            if (request.Items == null || request.Items.Count == 0)
                return BadRequest(new { message = "Cart cannot be empty." });

            var (phoneOk, phoneErr) = InputSecurityValidator.ValidatePhone(request.CustomerPhone);
            if (!phoneOk) return BadRequest(new { message = phoneErr });

            if (string.IsNullOrWhiteSpace(request.DeliveryAddress) || request.DeliveryAddress.Trim().Length < 5)
                return BadRequest(new { message = "Please provide a valid delivery address." });

            var kitchen = await _context.Kitchens
                .Include(k => k.MenuItems)
                .FirstOrDefaultAsync(k => k.Id == request.KitchenId);

            if (kitchen == null || kitchen.ApprovalStatus != KitchenApprovalStatus.Approved || kitchen.IsFrozen)
                return BadRequest(new { message = "Selected kitchen is not available on the marketplace." });

            if (!kitchen.IsAvailable)
                return BadRequest(new { message = "This kitchen is currently closed and not accepting new orders." });

            var userId = GetCurrentUserId()?.ToString() ?? string.Empty;

            var orderItems = new List<OrderItem>();
            decimal subtotal = 0;

            foreach (var itemReq in request.Items)
            {
                if (itemReq.Quantity <= 0 || itemReq.Quantity > 50)
                    return BadRequest(new { message = "Item quantity must be between 1 and 50." });

                var menuItem = kitchen.MenuItems.FirstOrDefault(m => m.Id == itemReq.MenuItemId);
                if (menuItem == null || !menuItem.IsAvailable)
                    return BadRequest(new { message = $"Item '{itemReq.ItemName}' is no longer available." });

                var unitPrice = menuItem.DiscountPrice ?? menuItem.Price;
                subtotal += unitPrice * itemReq.Quantity;

                orderItems.Add(new OrderItem
                {
                    MenuItemId = menuItem.Id,
                    ItemName = InputSecurityValidator.SanitizePlain(itemReq.ItemName, 200),
                    UnitPrice = unitPrice,
                    Quantity = itemReq.Quantity,
                    SpecialInstructions = InputSecurityValidator.SanitizePlain(itemReq.SpecialInstructions, 300)
                });
            }

            var deliveryFee = kitchen.DeliveryFee;
            var grandTotal = subtotal + deliveryFee;
            // Deposit rounded to nearest 5 for easy payment
            var rawDeposit = grandTotal * (kitchen.DepositPercentage / 100m);
            var depositAmount = OrderDomainService.RoundDepositToNearestFive(rawDeposit);

            var order = new MasterOrder
            {
                OrderNumber = $"KT-{Random.Shared.Next(100000, 999999)}",
                CustomerId = userId,
                CustomerName = InputSecurityValidator.SanitizePlain(request.CustomerName, 150),
                CustomerPhone = InputSecurityValidator.SanitizePlain(request.CustomerPhone, 40),
                CustomerWhatsApp = InputSecurityValidator.SanitizePlain(
                    string.IsNullOrWhiteSpace(request.CustomerWhatsApp) ? request.CustomerPhone : request.CustomerWhatsApp, 40),
                DeliveryAddress = InputSecurityValidator.SanitizePlain(request.DeliveryAddress, 500),
                DeliveryNotes = InputSecurityValidator.SanitizePlain(request.DeliveryNotes, 500),
                PaymentMethod = request.PaymentMethod,
                PaymentOption = request.PaymentOption,
                PaymentStatus = PaymentStatus.Pending,
                DepositAmount = depositAmount,
                PaidAmount = 0,
                GrandTotal = grandTotal,
                CreatedAt = DateTime.UtcNow,
                SubOrders = new List<SubOrder>
                {
                    new SubOrder
                    {
                        KitchenId = kitchen.Id,
                        KitchenName = InputSecurityValidator.SanitizePlain(request.KitchenName, 200),
                        OrderType = request.OrderType,
                        ScheduledDateTime = InputSecurityValidator.SanitizePlain(request.ScheduledDateTime, 80),
                        RecurringScheduleText = InputSecurityValidator.SanitizePlain(request.RecurringScheduleText, 200),
                        Status = OrderStatus.PendingApproval,
                        Subtotal = subtotal,
                        DeliveryFee = deliveryFee,
                        Total = grandTotal,
                        Items = orderItems
                    }
                }
            };

            _context.MasterOrders.Add(order);
            if (Guid.TryParse(userId, out var parsedUserId))
            {
                var userCart = await _context.UserCartItems
                    .Where(c => c.UserId == parsedUserId)
                    .ToListAsync();
                if (userCart.Count > 0)
                    _context.UserCartItems.RemoveRange(userCart);
            }
            await _context.SaveChangesAsync();

            var sub = order.SubOrders[0];

            await _hubContext.Clients.Group($"Kitchen_{kitchen.Id}").SendAsync("ReceiveNewOrderAlert", new
            {
                MasterOrderId = order.Id,
                SubOrderId = sub.Id,
                OrderNumber = order.OrderNumber,
                KitchenId = kitchen.Id,
                CustomerName = order.CustomerName,
                ItemsCount = sub.Items.Count,
                Total = sub.Total,
                Status = sub.Status.ToString()
            });

            var itemsSummary = string.Join(", ", sub.Items.Select(i => $"{i.Quantity}x {i.ItemName}"));
            var waLog = await _whatsAppBot.SendNotificationAsync(
                order.Id,
                kitchen.WhatsAppNumber,
                "KitchenOwner",
                "NEW_ORDER_PENDING_APPROVAL",
                $"🍽️ طلب جديد #{order.OrderNumber} بانتظار موافقتك!\nالعميل: {order.CustomerName}\nالأصناف: {itemsSummary}\nالإجمالي: {order.GrandTotal}₺ | العربون المقرب: {order.DepositAmount}₺");

            return CreatedAtAction(nameof(GetOrderById), new { id = order.Id }, new
            {
                order,
                whatsAppNotification = waLog
            });
        }

        [HttpGet("my")]
        [Authorize]
        public async Task<IActionResult> GetMyOrders()
        {
            var userId = GetCurrentUserId()?.ToString() ?? string.Empty;
            var orders = await _context.MasterOrders
                .Where(o => o.CustomerId == userId)
                .Include(o => o.SubOrders)
                .ThenInclude(s => s.Items)
                .OrderByDescending(o => o.CreatedAt)
                .ToListAsync();

            return Ok(orders);
        }

        /// <summary>
        /// Strict RBAC: Only the owning KitchenOwner can view their kitchen's operational order queue.
        /// </summary>
        [HttpGet("kitchen/{kitchenId:guid}")]
        [Authorize(Roles = "KitchenOwner")]
        public async Task<IActionResult> GetKitchenOrders(Guid kitchenId)
        {
            var userId = GetCurrentUserId();
            var kitchen = await _context.Kitchens.FindAsync(kitchenId);
            if (kitchen == null || !userId.HasValue || kitchen.UserId != userId.Value)
                return Forbid();

            var orders = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .ThenInclude(s => s.Items)
                .Where(o => o.SubOrders.Any(s => s.KitchenId == kitchenId))
                .OrderByDescending(o => o.CreatedAt)
                .ToListAsync();

            return Ok(orders);
        }

        [HttpGet("all")]
        [Authorize(Roles = "PlatformAdmin")]
        public async Task<IActionResult> GetAllOrders()
        {
            var orders = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .ThenInclude(s => s.Items)
                .OrderByDescending(o => o.CreatedAt)
                .ToListAsync();

            return Ok(orders);
        }

        /// <summary>
        /// Dedicated Order Details endpoint returning full order, WhatsApp logs, and reviews.
        /// </summary>
        [HttpGet("{id:guid}")]
        [Authorize]
        public async Task<IActionResult> GetOrderById(Guid id)
        {
            var order = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .ThenInclude(s => s.Items)
                .FirstOrDefaultAsync(o => o.Id == id);

            if (order == null) return NotFound();

            var notifications = await _context.WhatsAppNotifications
                .Where(n => n.OrderId == id)
                .OrderByDescending(n => n.CreatedAt)
                .ToListAsync();

            var reviews = await _context.Reviews
                .Where(r => r.OrderId == id)
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync();

            return Ok(new { order, notifications, reviews });
        }

        /// <summary>
        /// Strict RBAC: KitchenOwner approves order -> moves to AwaitingPayment with nearest-5 rounded deposit.
        /// </summary>
        [HttpPut("{orderId:guid}/approve")]
        [Authorize(Roles = "KitchenOwner")]
        public async Task<IActionResult> ApproveOrder(Guid orderId, [FromBody] ApproveOrderRequest? request)
        {
            var order = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            if (order == null) return NotFound();
            if (!await IsOrderKitchenOwnerAsync(order)) return Forbid();

            foreach (var sub in order.SubOrders)
            {
                sub.Status = OrderStatus.AwaitingPayment;
                if (!string.IsNullOrWhiteSpace(request?.KitchenNotes))
                    sub.KitchenNotes = InputSecurityValidator.SanitizePlain(request.KitchenNotes, 500);
            }

            if (request?.CustomDepositAmount is > 0 && request.CustomDepositAmount <= order.GrandTotal)
                order.DepositAmount = OrderDomainService.RoundDepositToNearestFive(request.CustomDepositAmount.Value);

            order.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            var waLog = await _whatsAppBot.SendNotificationAsync(
                order.Id,
                order.CustomerWhatsApp,
                "Customer",
                "ORDER_APPROVED_AWAITING_PAYMENT",
                $"✅ وافق المطبخ على طلبك #{order.OrderNumber}! لتأكيد طلبك يرجى دفع العربون ({order.DepositAmount}₺) ورفع إيصال الدفع أو الدفع بالبطاقة من صفحة 'طلباتي'.");

            return Ok(new { message = "Order approved. Awaiting customer deposit/payment.", order, whatsAppNotification = waLog });
        }

        [HttpPut("{orderId:guid}/reject")]
        [Authorize(Roles = "KitchenOwner")]
        public async Task<IActionResult> RejectOrder(Guid orderId, [FromBody] ApproveOrderRequest? request)
        {
            var order = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            if (order == null) return NotFound();
            if (!await IsOrderKitchenOwnerAsync(order)) return Forbid();

            foreach (var sub in order.SubOrders)
            {
                sub.Status = OrderStatus.Rejected;
                if (!string.IsNullOrWhiteSpace(request?.KitchenNotes))
                    sub.KitchenNotes = InputSecurityValidator.SanitizePlain(request.KitchenNotes, 500);
            }

            order.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Order rejected.", order });
        }

        /// <summary>
        /// Customer confirms approved order by either uploading a deposit/full-payment receipt
        /// OR paying via Card (Pluggable PaymentGateway). Auto-confirms immediately!
        /// </summary>
        [HttpPost("{orderId:guid}/pay")]
        [Authorize]
        public async Task<IActionResult> ConfirmPayment(Guid orderId, [FromBody] PayOrderRequest request)
        {
            var order = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            if (order == null) return NotFound();

            var firstSub = order.SubOrders.FirstOrDefault();
            if (firstSub == null || firstSub.Status != OrderStatus.AwaitingPayment)
                return BadRequest(new { message = "Order must be approved by the kitchen before payment." });

            var amountToCharge = request.PaymentOption == PaymentOption.FullAmount
                ? order.GrandTotal
                : (order.DepositAmount > 0 ? order.DepositAmount : OrderDomainService.RoundDepositToNearestFive(order.GrandTotal * 0.3m));

            CardPaymentResult? cardResult = null;
            if (request.PaymentMethod == PaymentMethod.CreditCardIyzico)
            {
                cardResult = await _paymentGateway.ChargeCardAsync(new CardPaymentRequest
                {
                    CardHolderName = request.CardHolderName ?? order.CustomerName,
                    CardNumber = request.CardNumber ?? string.Empty,
                    Expiry = request.CardExpiry ?? string.Empty,
                    Cvc = request.CardCvc ?? string.Empty,
                    Amount = amountToCharge,
                    ReferenceId = order.OrderNumber
                });

                if (!cardResult.Success)
                    return BadRequest(new { message = cardResult.Message });

                order.PaymentReceiptUrl = $"CARD:{cardResult.TransactionId} ({cardResult.MaskedCard})";
            }
            else
            {
                if (string.IsNullOrWhiteSpace(request.ReceiptUrl))
                    return BadRequest(new { message = "Please upload your deposit/payment receipt document to confirm your order." });

                order.PaymentReceiptUrl = request.ReceiptUrl.Trim();
            }

            order.PaymentOption = request.PaymentOption;
            order.PaymentMethod = request.PaymentMethod;
            order.PaidAmount = amountToCharge;
            order.PaymentStatus = request.PaymentOption == PaymentOption.FullAmount
                ? PaymentStatus.Paid
                : PaymentStatus.DepositPaid;

            foreach (var sub in order.SubOrders)
                sub.Status = OrderStatus.Confirmed;

            order.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            var kitchen = await _context.Kitchens.FindAsync(firstSub.KitchenId);
            var paymentLabel = request.PaymentOption == PaymentOption.FullAmount ? "المبلغ الكامل" : "العربون";

            var waLog = await _whatsAppBot.SendNotificationAsync(
                order.Id,
                kitchen?.WhatsAppNumber ?? string.Empty,
                "KitchenOwner",
                "PAYMENT_CONFIRMED",
                $"💰 تم استلام {paymentLabel} ({order.PaidAmount}₺) وتأكيد الطلب #{order.OrderNumber} تلقائياً.");

            return Ok(new
            {
                message = "Payment confirmed! Your order is now confirmed.",
                order,
                cardResult,
                whatsAppNotification = waLog
            });
        }

        /// <summary>
        /// Customer cancellation endpoint:
        /// - Before deposit is paid (PendingApproval / AwaitingPayment): cancels order immediately.
        /// - After deposit is paid (Confirmed / Preparing / etc.): sends a cancellation request to the kitchen.
        /// </summary>
        [HttpPost("{orderId:guid}/cancel")]
        [Authorize]
        public async Task<IActionResult> CancelOrRequestCancellation(Guid orderId, [FromBody] CancelOrderRequest? request)
        {
            var order = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            if (order == null) return NotFound();

            var userId = GetCurrentUserId()?.ToString();
            if (order.CustomerId != userId) return Forbid();

            var firstSub = order.SubOrders.FirstOrDefault();
            if (firstSub == null) return BadRequest(new { message = "Invalid order." });

            if (firstSub.Status == OrderStatus.Delivered || firstSub.Status == OrderStatus.Cancelled || firstSub.Status == OrderStatus.Rejected)
                return BadRequest(new { message = "This order can no longer be cancelled." });

            var depositAlreadyPaid = order.PaidAmount > 0 ||
                order.PaymentStatus == PaymentStatus.DepositPaid ||
                order.PaymentStatus == PaymentStatus.Paid;

            var reason = InputSecurityValidator.SanitizePlain(request?.Reason ?? "Customer requested cancellation", 500);

            if (!depositAlreadyPaid && (firstSub.Status == OrderStatus.PendingApproval || firstSub.Status == OrderStatus.AwaitingPayment))
            {
                foreach (var sub in order.SubOrders)
                    sub.Status = OrderStatus.Cancelled;

                order.CancellationReason = reason;
                order.UpdatedAt = DateTime.UtcNow;
                await _context.SaveChangesAsync();

                return Ok(new
                {
                    cancelledDirectly = true,
                    message = "Order cancelled successfully before deposit payment.",
                    order
                });
            }

            // Deposit already paid -> send cancellation request to kitchen instead of cancelling directly
            order.CancellationRequested = true;
            order.CancellationReason = reason;
            order.CancellationRequestedAt = DateTime.UtcNow;
            order.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            var kitchen = await _context.Kitchens.FindAsync(firstSub.KitchenId);
            await _whatsAppBot.SendNotificationAsync(
                order.Id,
                kitchen?.WhatsAppNumber ?? string.Empty,
                "KitchenOwner",
                "CANCELLATION_REQUESTED",
                $"⚠️ طلب إلغاء للطلب المدفوع #{order.OrderNumber} من {order.CustomerName}. السبب: {reason}. يرجى التواصل مع العميل أو الرد من لوحة المطبخ.");

            return Ok(new
            {
                cancelledDirectly = false,
                message = "Deposit was already paid. A cancellation request has been sent to the kitchen for approval.",
                order
            });
        }

        /// <summary>
        /// Strict RBAC: KitchenOwner approves or declines a post-deposit cancellation request.
        /// </summary>
        [HttpPut("{orderId:guid}/resolve-cancel")]
        [Authorize(Roles = "KitchenOwner")]
        public async Task<IActionResult> ResolveCancellationRequest(Guid orderId, [FromBody] ResolveCancelRequest request)
        {
            var order = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            if (order == null) return NotFound();
            if (!await IsOrderKitchenOwnerAsync(order)) return Forbid();

            order.CancellationRequested = false;
            if (request.ApproveCancel)
            {
                foreach (var sub in order.SubOrders)
                    sub.Status = OrderStatus.Cancelled;
            }
            order.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                message = request.ApproveCancel ? "Cancellation approved." : "Cancellation request declined.",
                order
            });
        }

        [HttpPut("{masterId:guid}/subs/{subId:guid}/status")]
        [Authorize(Roles = "KitchenOwner")]
        public async Task<IActionResult> UpdateSubOrderStatus(Guid masterId, Guid subId, [FromBody] UpdateStatusRequest request)
        {
            var order = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .FirstOrDefaultAsync(o => o.Id == masterId);

            if (order == null) return NotFound();
            if (!await IsOrderKitchenOwnerAsync(order)) return Forbid();

            var subOrder = order.SubOrders.FirstOrDefault(s => s.Id == subId);
            if (subOrder == null) return NotFound();

            subOrder.Status = request.NewStatus;
            order.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            await _hubContext.Clients.Group($"Order_{masterId}").SendAsync("ReceiveOrderStatusUpdate", new
            {
                MasterOrderId = masterId,
                SubOrderId = subId,
                NewStatus = request.NewStatus.ToString()
            });

            var statusMessage = request.NewStatus switch
            {
                OrderStatus.Preparing => $"👨‍🍳 بدأ المطبخ بتحضير طلبك #{order.OrderNumber}!",
                OrderStatus.ReadyForPickup => $"📦 طلبك #{order.OrderNumber} جاهز الآن!",
                OrderStatus.OutForDelivery => $"🛵 طلبك #{order.OrderNumber} في طريقه إليك الآن!",
                OrderStatus.Delivered => $"🎉 تم توصيل طلبك #{order.OrderNumber} بالهناء والشفاء!",
                _ => $"🔔 تحديث لحالة طلبك #{order.OrderNumber}: {request.NewStatus}"
            };

            var waLog = await _whatsAppBot.SendNotificationAsync(
                order.Id,
                order.CustomerWhatsApp,
                "Customer",
                $"ORDER_{request.NewStatus.ToString().ToUpperInvariant()}",
                statusMessage);

            return Ok(new { message = "Status updated successfully", status = subOrder.Status.ToString(), whatsAppNotification = waLog });
        }

        private Guid? GetCurrentUserId()
        {
            var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
            return Guid.TryParse(sub, out var id) ? id : null;
        }

        private async Task<bool> IsOrderKitchenOwnerAsync(MasterOrder order)
        {
            var userId = GetCurrentUserId();
            var kitchenId = order.SubOrders.FirstOrDefault()?.KitchenId;
            if (!userId.HasValue || !kitchenId.HasValue) return false;

            var kitchen = await _context.Kitchens.FindAsync(kitchenId.Value);
            return kitchen != null && kitchen.UserId == userId.Value;
        }
    }

    public class CreateOrderRequest
    {
        public Guid KitchenId { get; set; }
        public string KitchenName { get; set; } = string.Empty;
        public string CustomerName { get; set; } = string.Empty;
        public string CustomerPhone { get; set; } = string.Empty;
        public string? CustomerWhatsApp { get; set; }
        public string DeliveryAddress { get; set; } = string.Empty;
        public string? DeliveryNotes { get; set; }
        public OrderType OrderType { get; set; } = OrderType.Immediate;
        public string? ScheduledDateTime { get; set; }
        public string? RecurringScheduleText { get; set; }
        public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.IbanTransfer;
        public PaymentOption PaymentOption { get; set; } = PaymentOption.Deposit;
        public List<CreateOrderItemRequest> Items { get; set; } = new();
    }

    public class CreateOrderItemRequest
    {
        public Guid MenuItemId { get; set; }
        public string ItemName { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public string? SpecialInstructions { get; set; }
    }

    public class ApproveOrderRequest
    {
        public decimal? CustomDepositAmount { get; set; }
        public string? KitchenNotes { get; set; }
    }

    public class PayOrderRequest
    {
        public PaymentOption PaymentOption { get; set; } = PaymentOption.Deposit;
        public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.IbanTransfer;
        public string? ReceiptUrl { get; set; }
        public string? CardHolderName { get; set; }
        public string? CardNumber { get; set; }
        public string? CardExpiry { get; set; }
        public string? CardCvc { get; set; }
    }

    public class CancelOrderRequest
    {
        public string? Reason { get; set; }
    }

    public class ResolveCancelRequest
    {
        public bool ApproveCancel { get; set; }
    }

    public class UpdateStatusRequest
    {
        public OrderStatus NewStatus { get; set; }
    }
}
