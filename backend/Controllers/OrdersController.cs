using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Kitchen.Api.Data;
using Kitchen.Api.Hubs;
using Kitchen.Api.Models;
using System;
using System.Threading.Tasks;

namespace Kitchen.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class OrdersController : ControllerBase
    {
        private readonly KitchenDbContext _context;
        private readonly IHubContext<KitchenAlarmHub> _hubContext;

        public OrdersController(KitchenDbContext context, IHubContext<KitchenAlarmHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        [HttpPost]
        public async Task<IActionResult> CreateOrder([FromBody] MasterOrder order)
        {
            if (string.IsNullOrWhiteSpace(order.OrderNumber))
            {
                order.OrderNumber = $"KT-{Random.Shared.Next(100000, 999999)}";
            }

            _context.MasterOrders.Add(order);
            await _context.SaveChangesAsync();

            // Broadcast real-time alarm alert to each kitchen involved in this unified checkout
            foreach (var sub in order.SubOrders)
            {
                await _hubContext.Clients.Group($"Kitchen_{sub.KitchenId}").SendAsync("ReceiveNewOrderAlert", new
                {
                    MasterOrderId = order.Id,
                    SubOrderId = sub.Id,
                    OrderNumber = order.OrderNumber,
                    KitchenId = sub.KitchenId,
                    CustomerName = order.CustomerName,
                    ItemsCount = sub.Items.Count,
                    Total = sub.Total,
                    OrderType = sub.OrderType.ToString()
                });
            }

            return CreatedAtAction(nameof(GetOrderById), new { id = order.Id }, order);
        }

        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetOrderById(Guid id)
        {
            var order = await _context.MasterOrders
                .Include(o => o.SubOrders)
                .ThenInclude(s => s.Items)
                .FirstOrDefaultAsync(o => o.Id == id);

            if (order == null) return NotFound();

            return Ok(order);
        }

        [HttpPut("{masterId:guid}/subs/{subId:guid}/status")]
        public async Task<IActionResult> UpdateSubOrderStatus(Guid masterId, Guid subId, [FromBody] UpdateStatusRequest request)
        {
            var subOrder = await _context.SubOrders
                .FirstOrDefaultAsync(s => s.Id == subId && s.MasterOrderId == masterId);

            if (subOrder == null) return NotFound();

            subOrder.Status = request.NewStatus;
            await _context.SaveChangesAsync();

            // Notify Customer Room of progress
            await _hubContext.Clients.Group($"Order_{masterId}").SendAsync("ReceiveOrderStatusUpdate", new
            {
                MasterOrderId = masterId,
                SubOrderId = subId,
                NewStatus = request.NewStatus.ToString()
            });

            return Ok(new { message = "Status updated successfully", status = subOrder.Status.ToString() });
        }
    }

    public class UpdateStatusRequest
    {
        public OrderStatus NewStatus { get; set; }
    }
}
