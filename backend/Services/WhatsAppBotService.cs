using System;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Kitchen.Api.Data;
using Kitchen.Api.Models;

namespace Kitchen.Api.Services
{
    public interface IWhatsAppBotService
    {
        Task<WhatsAppNotificationLog> SendNotificationAsync(
            Guid? orderId,
            string recipientPhone,
            string recipientRole,
            string eventType,
            string messageBody);
    }

    /// <summary>
    /// WhatsApp Bot Notification Service:
    /// - Sends automated WhatsApp messages via Meta WhatsApp Cloud API when
    ///   WHATSAPP_API_TOKEN and WHATSAPP_PHONE_NUMBER_ID are configured.
    /// - Always persists a WhatsAppNotificationLog entry with a wa.me deep link fallback
    ///   so kitchens and customers have a full audit trail and 1-click WhatsApp continuity.
    /// </summary>
    public class WhatsAppBotService : IWhatsAppBotService
    {
        private readonly KitchenDbContext _context;
        private readonly IHttpClientFactory _httpClientFactory;

        public WhatsAppBotService(KitchenDbContext context, IHttpClientFactory httpClientFactory)
        {
            _context = context;
            _httpClientFactory = httpClientFactory;
        }

        public async Task<WhatsAppNotificationLog> SendNotificationAsync(
            Guid? orderId,
            string recipientPhone,
            string recipientRole,
            string eventType,
            string messageBody)
        {
            var normalizedDigits = Regex.Replace(recipientPhone ?? string.Empty, @"[^\d]", string.Empty);
            var deepLink = string.IsNullOrWhiteSpace(normalizedDigits)
                ? null
                : $"https://wa.me/{normalizedDigits}?text={Uri.EscapeDataString(messageBody)}";

            var deliveryStatus = "Queued (DeepLink Ready)";

            var apiToken = Environment.GetEnvironmentVariable("WHATSAPP_API_TOKEN");
            var phoneNumberId = Environment.GetEnvironmentVariable("WHATSAPP_PHONE_NUMBER_ID");

            if (!string.IsNullOrWhiteSpace(apiToken) &&
                !string.IsNullOrWhiteSpace(phoneNumberId) &&
                !string.IsNullOrWhiteSpace(normalizedDigits))
            {
                try
                {
                    var client = _httpClientFactory.CreateClient();
                    client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", apiToken);

                    var payload = new
                    {
                        messaging_product = "whatsapp",
                        to = normalizedDigits,
                        type = "text",
                        text = new { body = messageBody }
                    };

                    var content = new StringContent(
                        JsonSerializer.Serialize(payload),
                        Encoding.UTF8,
                        "application/json");

                    var response = await client.PostAsync(
                        $"https://graph.facebook.com/v20.0/{phoneNumberId}/messages",
                        content);

                    deliveryStatus = response.IsSuccessStatusCode ? "Sent (WhatsApp Cloud API)" : $"API Error ({(int)response.StatusCode})";
                }
                catch (Exception ex)
                {
                    deliveryStatus = $"Fallback ({ex.Message[..Math.Min(ex.Message.Length, 30)]})";
                }
            }

            var log = new WhatsAppNotificationLog
            {
                OrderId = orderId,
                RecipientPhone = recipientPhone ?? string.Empty,
                RecipientRole = recipientRole,
                EventType = eventType,
                MessageBody = messageBody,
                DeliveryStatus = deliveryStatus,
                WhatsAppDeepLink = deepLink,
                CreatedAt = DateTime.UtcNow
            };

            _context.WhatsAppNotifications.Add(log);
            await _context.SaveChangesAsync();

            return log;
        }
    }
}
