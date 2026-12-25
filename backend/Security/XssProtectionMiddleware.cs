using System.IO;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;

namespace Kitchen.Api.Security
{
    public class XssProtectionMiddleware
    {
        private readonly RequestDelegate _next;

        public XssProtectionMiddleware(RequestDelegate next)
        {
            _next = next;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            // Check query string parameters for XSS/injection payloads
            foreach (var q in context.Request.Query)
            {
                if (InputSecurityValidator.ContainsDangerousPayload(q.Value.ToString()))
                {
                    await RejectRequest(context, $"Potentially unsafe input detected in query parameter '{q.Key}'.");
                    return;
                }
            }

            // Inspect JSON request bodies (skipping binary/base64 upload endpoint)
            var path = context.Request.Path.Value ?? string.Empty;
            if (!path.StartsWith("/api/upload") &&
                (context.Request.Method == HttpMethods.Post ||
                 context.Request.Method == HttpMethods.Put ||
                 context.Request.Method == HttpMethods.Patch) &&
                context.Request.ContentType?.Contains("application/json") == true)
            {
                context.Request.EnableBuffering();
                using var reader = new StreamReader(context.Request.Body, Encoding.UTF8, leaveOpen: true);
                var body = await reader.ReadToEndAsync();
                context.Request.Body.Position = 0;

                if (InputSecurityValidator.ContainsDangerousPayload(body))
                {
                    await RejectRequest(context, "Security alert: XSS or script injection payload detected and blocked.");
                    return;
                }
            }

            // Add security response headers
            context.Response.Headers["X-Content-Type-Options"] = "nosniff";
            context.Response.Headers["X-Frame-Options"] = "DENY";
            context.Response.Headers["Referrer-Policy"] = "strict-origin-when-cross-origin";

            await _next(context);
        }

        private static async Task RejectRequest(HttpContext context, string message)
        {
            context.Response.StatusCode = StatusCodes.Status400BadRequest;
            context.Response.ContentType = "application/json";
            var payload = JsonSerializer.Serialize(new
            {
                error = "SECURITY_VALIDATION_FAILED",
                message
            });
            await context.Response.WriteAsync(payload);
        }
    }
}
