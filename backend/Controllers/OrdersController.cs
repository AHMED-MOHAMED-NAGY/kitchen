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

        public OrdersController(
            KitchenDbContext context,
            IHubContext<KitchenAlarmHub> hubContext,
            IWhatsAppBotService whatsAppBot)
        {
            _context = context;
            _hubContext = hubContext;
            _whatsAppBot = whatsAppBot;
        }

        /// <summary>
        /// Create a new order (single-kitchen enforced now, SubOrders list keeps it scalable for multi-kitchen later).
        /// Rejects orders if the kitchen is unavailable or not Admin-approved.
        /// Starts in PendingApproval until the kitchen approves it.
        /// </summary>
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

            // Enforce single-kitchen cart policy (scalable via SubOrders collection)
            var kitchen = await _context.Kitchens
                .Include(k => k.MenuItems)
                .FirstOrDefaultAsync(k => k.Id == request.KitchenId);

            if (kitchen == null || kitchen.ApprovalStatus != KitchenApprovalStatus.Approved)
                return BadRequest(new { message = "Selected kitchen is not available on the marketplace." });

            if (!kitchen.IsAvailable)
                return BadRequest(new { message = "This kitchen is currently unavailable and not accepting new orders." });

            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                ?? string.Empty;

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
            var depositAmount = Math.Round(grandTotal * (kitchen.DepositPercentage / 100m), 2);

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
            await _context.SaveChangesAsync();

            var sub = order.SubOrders[0];

            // Real-time SignalR alarm to Kitchen Tablet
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

            // WhatsApp Bot notification to Kitchen
            var itemsSummary = string.Join(", ", sub.Items.Select(i => $"{i.Quantity}x {i.ItemName}"));
            var waLog = await _whatsAppBot.SendNotificationAsync(
                order.Id,
                kitchen.WhatsAppNumber,
                "KitchenOwner",
                "NEW_ORDER_PENDING_APPROVAL",
                $"🍽️ طلب جديد #{order.OrderNumber} بانتظار موافقتك!\nالعميل: {order.CustomerName} ({order.CustomerPhone})\nالأصناف: {itemsSummary}\nالإجمالي: {order.GrandTotal}₺ | العربون المطلوب: {order.DepositAmount}₺\nيرجى فتح لوحة المطبخ للموافقة أو الرفض.");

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
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
                ?? string.Empty;

            var orders = await _context.MasterOrders
                .Where(o => o.CustomerId == userId)
                .Include(o => o.SubOrders)
                .ThenInclude(s => s.Items)
                .OrderByDescending(o => o.CreatedAt)
                .ToListAsync();

            return Ok(orders);
        }

        [HttpGet("kitchen/{kitchenId:guid}")]
        [Authorize(Roles = "KitchenOwner,PlatformAdmin")]
        public async Task<IActionResult> GetKitchenOrders(Guid kitchenId)
        {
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

            return Ok(new { order, notifications });
        }

        /// <summary>
        /// Step 2 of workflow: Kitchen approves the order -> moves to AwaitingPayment
        /// so the customer can pay either the Deposit or Full Amount to confirm.
        /// </summary>
        [HttpPut("{orderId:guid}/approve")]
        [Authorize(Roles = "KitchenOwner,PlatformAdmin")]
        public async Task<IActionResult> ApproveOrder(Guid orderId, [FromBody] ApproveOrderRequest? request)
        {
            var order = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            if (order == null) return NotFound();

            foreach (var sub in order.SubOrders)
            {
                sub.Status = OrderStatus.AwaitingPayment;
                if (!string.IsNullOrWhiteSpace(request?.KitchenNotes))
                    sub.KitchenNotes = InputSecurityValidator.SanitizePlain(request.KitchenNotes, 500);
            }

            if (request?.CustomDepositAmount is > 0 && request.CustomDepositAmount <= order.GrandTotal)
                order.DepositAmount = request.CustomDepositAmount.Value;

            order.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            var waLog = await _whatsAppBot.SendNotificationAsync(
                order.Id,
                order.CustomerWhatsApp,
                "Customer",
                "ORDER_APPROVED_AWAITING_PAYMENT",
                $"✅ وافق المطبخ على طلبك #{order.OrderNumber}!\nلتأكيد الطلب والبدء بالتحضير، يرجى دفع العربون ({order.DepositAmount}₺) أو المبلغ الكامل ({order.GrandTotal}₺) من صفحة 'طلباتي'.");

            return Ok(new { message = "Order approved. Awaiting customer deposit or full payment.", order, whatsAppNotification = waLog });
        }

        [HttpPut("{orderId:guid}/reject")]
        [Authorize(Roles = "KitchenOwner,PlatformAdmin")]
        public async Task<IActionResult> RejectOrder(Guid orderId, [FromBody] ApproveOrderRequest? request)
        {
            var order = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .FirstOrDefaultAsync(o => o.Id == orderId);

            if (order == null) return NotFound();

            foreach (var sub in order.SubOrders)
            {
                sub.Status = OrderStatus.Rejected;
                if (!string.IsNullOrWhiteSpace(request?.KitchenNotes))
                    sub.KitchenNotes = InputSecurityValidator.SanitizePlain(request.KitchenNotes, 500);
            }

            order.UpdatedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();

            var waLog = await _whatsAppBot.SendNotificationAsync(
                order.Id,
                order.CustomerWhatsApp,
                "Customer",
                "ORDER_REJECTED",
                $"❌ نعتذر، لم يتمكن المطبخ من قبول طلبك #{order.OrderNumber} حالياً.");

            return Ok(new { message = "Order rejected.", order, whatsAppNotification = waLog });
        }

        /// <summary>
        /// Step 3 of workflow: Customer pays Deposit or Full Amount to confirm the approved order.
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

            order.PaymentOption = request.PaymentOption;
            order.PaymentMethod = request.PaymentMethod;
            order.PaymentReceiptUrl = InputSecurityValidator.SanitizePlain(request.ReceiptUrl, 500);

            if (request.PaymentOption == PaymentOption.FullAmount)
            {
                order.PaidAmount = order.GrandTotal;
                order.PaymentStatus = PaymentStatus.Paid;
            }
            else
            {
                order.PaidAmount = order.DepositAmount > 0 ? order.DepositAmount : Math.Round(order.GrandTotal * 0.3m, 2);
                order.PaymentStatus = PaymentStatus.DepositPaid;
            }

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
                $"💰 تم دفع {paymentLabel} ({order.PaidAmount}₺) وتأكيد الطلب #{order.OrderNumber} للعميل {order.CustomerName}. يمكنك البدء بالتحضير الآن!");

            return Ok(new { message = "Payment confirmed! Your order is now confirmed.", order, whatsAppNotification = waLog });
        }

        /// <summary>
        /// Update order tracking lifecycle (Preparing -> ReadyForPickup -> OutForDelivery -> Delivered)
        /// with automated WhatsApp Bot updates to the customer.
        /// </summary>
        [HttpPut("{masterId:guid}/subs/{subId:guid}/status")]
        [Authorize(Roles = "KitchenOwner,PlatformAdmin")]
        public async Task<IActionResult> UpdateSubOrderStatus(Guid masterId, Guid subId, [FromBody] UpdateStatusRequest request)
        {
            var order = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .FirstOrDefaultAsync(o => o.Id == masterId);

            var subOrder = order?.SubOrders.FirstOrDefault(s => s.Id == subId);
            if (order == null || subOrder == null) return NotFound();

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
                OrderStatus.Preparing => $"👨‍🍳 بدأ المطبخ بتحضير طلبك #{order.OrderNumber} بكل حب!",
                OrderStatus.ReadyForPickup => $"📦 طلبك #{order.OrderNumber} جاهز الآن للتسليم أو الاستلام!",
                OrderStatus.OutForDelivery => $"🛵 تم تسليم طلبك #{order.OrderNumber} للمندوب وهو في طريقه إليك الآن!",
                OrderStatus.Delivered => $"🎉 تم توصيل طلبك #{order.OrderNumber} بالهناء والشفاء! يسعدنا تقييمك من صفحة 'طلباتي'.",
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
    }

    public class UpdateStatusRequest
    {
        public OrderStatus NewStatus { get; set; }
    }
}
