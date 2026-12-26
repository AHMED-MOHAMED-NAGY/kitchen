using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Kitchen.Api.Data;
using Kitchen.Api.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace Kitchen.Api.Services
{
    public interface ISubscriptionService
    {
        Task<int> FreezeExpiredKitchensAsync();
        Task<(bool Success, string Message, KitchenProfile? Kitchen)> PaySubscriptionByCardAsync(Guid kitchenId, CardPaymentRequest cardRequest);
    }

    public class SubscriptionService : ISubscriptionService
    {
        private readonly KitchenDbContext _context;
        private readonly IPaymentGateway _paymentGateway;

        public SubscriptionService(KitchenDbContext context, IPaymentGateway paymentGateway)
        {
            _context = context;
            _paymentGateway = paymentGateway;
        }

        public async Task<int> FreezeExpiredKitchensAsync()
        {
            var now = DateTime.UtcNow;
            var expiredKitchens = await _context.Kitchens
                .Where(k =>
                    k.ApprovalStatus == KitchenApprovalStatus.Approved &&
                    !k.IsFrozen &&
                    k.SubscriptionEndDate != null &&
                    k.SubscriptionEndDate < now)
                .ToListAsync();

            foreach (var kitchen in expiredKitchens)
            {
                kitchen.IsFrozen = true;
                kitchen.IsAvailable = false;
                kitchen.SubscriptionStatus = SubscriptionStatus.Frozen;
            }

            if (expiredKitchens.Count > 0)
            {
                await _context.SaveChangesAsync();
            }

            return expiredKitchens.Count;
        }

        public async Task<(bool Success, string Message, KitchenProfile? Kitchen)> PaySubscriptionByCardAsync(
            Guid kitchenId,
            CardPaymentRequest cardRequest)
        {
            var kitchen = await _context.Kitchens.FindAsync(kitchenId);
            if (kitchen == null) return (false, "Kitchen not found.", null);

            cardRequest.Amount = kitchen.SubscriptionMonthlyFee > 0 ? kitchen.SubscriptionMonthlyFee : 500m;
            cardRequest.ReferenceId = $"SUB-{kitchen.Id}";

            var result = await _paymentGateway.ChargeCardAsync(cardRequest);
            if (!result.Success)
            {
                return (false, result.Message, kitchen);
            }

            var now = DateTime.UtcNow;
            var baseDate = kitchen.SubscriptionEndDate.HasValue && kitchen.SubscriptionEndDate.Value > now
                ? kitchen.SubscriptionEndDate.Value
                : now;

            kitchen.SubscriptionStartDate ??= now;
            kitchen.SubscriptionEndDate = baseDate.AddDays(30);
            kitchen.SubscriptionStatus = SubscriptionStatus.Active;
            kitchen.IsFrozen = false;
            kitchen.IsActive = true;
            kitchen.IsAvailable = true;

            await _context.SaveChangesAsync();
            return (true, $"Subscription renewed until {kitchen.SubscriptionEndDate:yyyy-MM-dd}. Transaction: {result.TransactionId}", kitchen);
        }
    }

    /// <summary>
    /// Background worker that automatically freezes kitchens whose subscription has expired unpaid.
    /// </summary>
    public class SubscriptionAutoFreezeHostedService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;

        public SubscriptionAutoFreezeHostedService(IServiceScopeFactory scopeFactory)
        {
            _scopeFactory = scopeFactory;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    using var scope = _scopeFactory.CreateScope();
                    var subService = scope.ServiceProvider.GetRequiredService<ISubscriptionService>();
                    var frozenCount = await subService.FreezeExpiredKitchensAsync();
                    if (frozenCount > 0)
                    {
                        Console.WriteLine($"[SubscriptionWorker] Automatically froze {frozenCount} expired kitchen(s).");
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[SubscriptionWorker] Check skipped: {ex.Message}");
                }

                await Task.Delay(TimeSpan.FromMinutes(30), stoppingToken);
            }
        }
    }
}
