using Microsoft.AspNetCore.SignalR;
using System.Threading.Tasks;

namespace Kitchen.Api.Hubs
{
    public class KitchenAlarmHub : Hub
    {
        public async Task JoinKitchenRoom(string kitchenId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"Kitchen_{kitchenId}");
        }

        public async Task LeaveKitchenRoom(string kitchenId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"Kitchen_{kitchenId}");
        }

        public async Task JoinCustomerOrderRoom(string orderId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"Order_{orderId}");
        }
    }
}
