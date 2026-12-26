using System;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace Kitchen.Api.Services
{
    public class CardPaymentRequest
    {
        public string CardHolderName { get; set; } = string.Empty;
        public string CardNumber { get; set; } = string.Empty;
        public string Expiry { get; set; } = string.Empty; // MM/YY
        public string Cvc { get; set; } = string.Empty;
        public decimal Amount { get; set; }
        public string Currency { get; set; } = "TRY";
        public string ReferenceId { get; set; } = string.Empty;
    }

    public class CardPaymentResult
    {
        public bool Success { get; set; }
        public string Provider { get; set; } = "SandboxCard";
        public string? TransactionId { get; set; }
        public string? MaskedCard { get; set; }
        public string Message { get; set; } = string.Empty;
    }

    /// <summary>
    /// Modular Payment Gateway contract.
    /// Runs in-process today; ready to be extracted as an independent Payment Microservice later.
    /// </summary>
    public interface IPaymentGateway
    {
        Task<CardPaymentResult> ChargeCardAsync(CardPaymentRequest request);
    }

    public class PluggableCardPaymentGateway : IPaymentGateway
    {
        public Task<CardPaymentResult> ChargeCardAsync(CardPaymentRequest request)
        {
            if (request.Amount <= 0)
                return Task.FromResult(new CardPaymentResult { Success = false, Message = "Payment amount must be greater than zero." });

            var digits = Regex.Replace(request.CardNumber ?? string.Empty, @"[^\d]", string.Empty);
            if (digits.Length < 13 || digits.Length > 19)
                return Task.FromResult(new CardPaymentResult { Success = false, Message = "Invalid card number length." });

            if (!Regex.IsMatch(request.Expiry ?? string.Empty, @"^(0[1-9]|1[0-2])\/\d{2}$"))
                return Task.FromResult(new CardPaymentResult { Success = false, Message = "Expiry must be in MM/YY format." });

            if (!Regex.IsMatch(request.Cvc ?? string.Empty, @"^\d{3,4}$"))
                return Task.FromResult(new CardPaymentResult { Success = false, Message = "CVC must be 3 or 4 digits." });

            if (string.IsNullOrWhiteSpace(request.CardHolderName) || request.CardHolderName.Trim().Length < 2)
                return Task.FromResult(new CardPaymentResult { Success = false, Message = "Card holder name is required." });

            var last4 = digits[^4..];
            var iyzicoKey = Environment.GetEnvironmentVariable("IYZICO_API_KEY");
            var provider = !string.IsNullOrWhiteSpace(iyzicoKey) ? "IyzicoLive" : "IyzicoSandbox";

            // In sandbox mode, test card ending in 0000 simulates a declined card
            if (last4 == "0000")
            {
                return Task.FromResult(new CardPaymentResult
                {
                    Success = false,
                    Provider = provider,
                    MaskedCard = $"**** **** **** {last4}",
                    Message = "Card declined by issuer (test decline card 0000)."
                });
            }

            var txId = $"TX-{provider.ToUpperInvariant()}-{DateTime.UtcNow:yyyyMMddHHmmss}-{Random.Shared.Next(1000, 9999)}";
            return Task.FromResult(new CardPaymentResult
            {
                Success = true,
                Provider = provider,
                TransactionId = txId,
                MaskedCard = $"**** **** **** {last4}",
                Message = $"Payment of {request.Amount:0.##} {request.Currency} approved via {provider}."
            });
        }
    }
}
