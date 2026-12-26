using System;

namespace Kitchen.Api.Services
{
    public static class OrderDomainService
    {
        /// <summary>
        /// Rounds a deposit amount to the nearest 5 (minimum 5) so bank transfers are clean and easy.
        /// Example: 93 -> 95, 92 -> 90, 103 -> 105.
        /// </summary>
        public static decimal RoundDepositToNearestFive(decimal rawDeposit)
        {
            if (rawDeposit <= 0) return 5m;
            var rounded = Math.Round(rawDeposit / 5m, MidpointRounding.AwayFromZero) * 5m;
            return Math.Max(5m, rounded);
        }
    }
}
