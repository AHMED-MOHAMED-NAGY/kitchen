using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Kitchen.Api.Data;
using Kitchen.Api.Models;
using Kitchen.Api.Security;
using Kitchen.Api.Services;
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace Kitchen.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class KitchensController : ControllerBase
    {
        private readonly KitchenDbContext _context;
        private readonly IWhatsAppBotService _whatsAppBot;
        private readonly ISubscriptionService _subscriptionService;

        public KitchensController(
            KitchenDbContext context,
            IWhatsAppBotService whatsAppBot,
            ISubscriptionService subscriptionService)
        {
            _context = context;
            _whatsAppBot = whatsAppBot;
            _subscriptionService = subscriptionService;
        }

        /// <summary>
        /// Public marketplace listing: returns approved, active, non-frozen kitchens.
        /// Automatically checks and freezes any expired unpaid kitchens first.
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetApproved()
        {
            await _subscriptionService.FreezeExpiredKitchensAsync();

            var kitchens = await _context.Kitchens
                .Where(k => k.IsActive && !k.IsFrozen && k.ApprovalStatus == KitchenApprovalStatus.Approved)
                .Include(k => k.MenuItems)
                .OrderByDescending(k => k.IsAvailable)
                .ThenByDescending(k => k.Rating)
                .ToListAsync();

            return Ok(kitchens);
        }

        /// <summary>
        /// KitchenOwner-only: fetch the logged-in kitchen owner's own kitchen (including subscription & freeze status).
        /// Strict RBAC: Admin cannot access private kitchen operational pages.
        /// </summary>
        [HttpGet("mine")]
        [Authorize(Roles = "KitchenOwner")]
        public async Task<IActionResult> GetMyKitchen()
        {
            await _subscriptionService.FreezeExpiredKitchensAsync();
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            var kitchen = await _context.Kitchens
                .Include(k => k.MenuItems)
                .FirstOrDefaultAsync(k => k.UserId == userId.Value);

            if (kitchen == null) return NotFound(new { message = "No kitchen profile found for this account." });
            return Ok(kitchen);
        }

        /// <summary>
        /// Admin-only listing: returns all kitchens including Pending, Rejected, and Frozen kitchens with subscription details.
        /// </summary>
        [HttpGet("all")]
        [Authorize(Roles = "PlatformAdmin")]
        public async Task<IActionResult> GetAllForAdmin()
        {
            await _subscriptionService.FreezeExpiredKitchensAsync();

            var kitchens = await _context.Kitchens
                .Include(k => k.MenuItems)
                .OrderBy(k => k.ApprovalStatus)
                .ThenByDescending(k => k.CreatedAt)
                .ToListAsync();

            return Ok(kitchens);
        }

        [HttpGet("{slug}")]
        public async Task<IActionResult> GetBySlug(string slug)
        {
            var kitchen = await _context.Kitchens
                .Include(k => k.MenuItems)
                .FirstOrDefaultAsync(k => k.Slug == slug);

            if (kitchen == null) return NotFound(new { message = "Kitchen not found" });
            return Ok(kitchen);
        }

        /// <summary>
        /// Admin-only: add a new kitchen + owner account directly from the Admin Panel.
        /// </summary>
        [HttpPost]
        [Authorize(Roles = "PlatformAdmin")]
        public async Task<IActionResult> AddKitchenByAdmin([FromBody] AdminCreateKitchenRequest request)
        {
            var (emailOk, emailErr) = InputSecurityValidator.ValidateEmail(request.OwnerEmail);
            if (!emailOk) return BadRequest(new { message = emailErr });

            var (passOk, passErr) = InputSecurityValidator.ValidatePassword(request.OwnerPassword);
            if (!passOk) return BadRequest(new { message = passErr });

            var (phoneOk, phoneErr) = InputSecurityValidator.ValidatePhone(request.PhoneNumber);
            if (!phoneOk) return BadRequest(new { message = phoneErr });

            if (string.IsNullOrWhiteSpace(request.BusinessName) || request.BusinessName.Trim().Length < 2)
                return BadRequest(new { message = "Kitchen business name is required." });

            var normalizedEmail = request.OwnerEmail.Trim().ToLowerInvariant();
            if (await _context.Users.AnyAsync(u => u.Email.ToLower() == normalizedEmail))
                return Conflict(new { message = "Owner email is already registered." });

            var owner = new User
            {
                Email = normalizedEmail,
                FullName = InputSecurityValidator.SanitizePlain(request.OwnerName ?? request.BusinessName, 150),
                PhoneNumber = InputSecurityValidator.SanitizePlain(request.PhoneNumber, 40),
                WhatsAppNumber = InputSecurityValidator.SanitizePlain(request.PhoneNumber, 40),
                DeliveryAddress = InputSecurityValidator.SanitizePlain(request.City ?? "İstanbul", 200),
                Role = UserRole.KitchenOwner,
                PreferredLanguage = "ar",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.OwnerPassword)
            };

            var cleanName = InputSecurityValidator.SanitizePlain(request.BusinessName, 120);
            var slugBase = Regex.Replace(cleanName.ToLowerInvariant(), @"[^a-z0-9]+", "-").Trim('-');
            if (string.IsNullOrWhiteSpace(slugBase)) slugBase = "kitchen";

            var now = DateTime.UtcNow;
            var days = request.SubscriptionDays > 0 ? request.SubscriptionDays : 30;
            var kitchen = new KitchenProfile
            {
                UserId = owner.Id,
                Slug = $"{slugBase}-{Random.Shared.Next(1000, 9999)}",
                BusinessNameJson = JsonSerializer.Serialize(new { ar = cleanName, en = cleanName, tr = cleanName }),
                DescriptionJson = JsonSerializer.Serialize(new
                {
                    ar = InputSecurityValidator.SanitizePlain(request.Description ?? "مطبخ معتمد على منصة مطبخ", 400),
                    en = InputSecurityValidator.SanitizePlain(request.Description ?? "Verified partner kitchen", 400),
                    tr = InputSecurityValidator.SanitizePlain(request.Description ?? "Onaylı ev mutfağı", 400)
                }),
                CuisineType = InputSecurityValidator.SanitizePlain(request.CuisineType ?? "Homemade", 100),
                ContactPhone = owner.PhoneNumber,
                WhatsAppNumber = owner.WhatsAppNumber,
                City = InputSecurityValidator.SanitizePlain(request.City ?? "İstanbul", 80),
                District = InputSecurityValidator.SanitizePlain(request.District ?? "", 100),
                LogoUrl = "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=300&auto=format&fit=crop&q=80",
                BannerUrl = "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&auto=format&fit=crop&q=80",
                SubscriptionMonthlyFee = request.SubscriptionMonthlyFee > 0 ? request.SubscriptionMonthlyFee : 500m,
                SubscriptionStartDate = now,
                SubscriptionEndDate = now.AddDays(days),
                SubscriptionStatus = SubscriptionStatus.Active,
                IsVerified = true,
                ApprovalStatus = KitchenApprovalStatus.Approved,
                IsAvailable = true,
                IsFrozen = false,
                IsActive = true
            };

            _context.Users.Add(owner);
            _context.Kitchens.Add(kitchen);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Kitchen added successfully.", kitchen });
        }

        /// <summary>
        /// Admin-only: permanently remove a kitchen from the platform.
        /// </summary>
        [HttpDelete("{id:guid}")]
        [Authorize(Roles = "PlatformAdmin")]
        public async Task<IActionResult> DeleteKitchen(Guid id)
        {
            var kitchen = await _context.Kitchens.Include(k => k.MenuItems).FirstOrDefaultAsync(k => k.Id == id);
            if (kitchen == null) return NotFound(new { message = "Kitchen not found." });

            _context.MenuItems.RemoveRange(kitchen.MenuItems);
            _context.Kitchens.Remove(kitchen);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Kitchen removed successfully." });
        }

        /// <summary>
        /// Admin-only: manually freeze a kitchen (e.g., unpaid subscription).
        /// </summary>
        [HttpPut("{id:guid}/freeze")]
        [Authorize(Roles = "PlatformAdmin")]
        public async Task<IActionResult> FreezeKitchen(Guid id)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound();

            kitchen.IsFrozen = true;
            kitchen.IsAvailable = false;
            kitchen.SubscriptionStatus = SubscriptionStatus.Frozen;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Kitchen frozen.", kitchen });
        }

        /// <summary>
        /// Admin-only: unfreeze a kitchen and extend subscription by 30 days.
        /// </summary>
        [HttpPut("{id:guid}/unfreeze")]
        [Authorize(Roles = "PlatformAdmin")]
        public async Task<IActionResult> UnfreezeKitchen(Guid id)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound();

            var now = DateTime.UtcNow;
            kitchen.IsFrozen = false;
            kitchen.IsActive = true;
            kitchen.IsAvailable = true;
            kitchen.SubscriptionStatus = SubscriptionStatus.Active;
            kitchen.SubscriptionStartDate ??= now;
            if (!kitchen.SubscriptionEndDate.HasValue || kitchen.SubscriptionEndDate.Value < now)
            {
                kitchen.SubscriptionEndDate = now.AddDays(30);
            }
            await _context.SaveChangesAsync();

            return Ok(new { message = "Kitchen unfrozen and subscription activated.", kitchen });
        }

        /// <summary>
        /// KitchenOwner-only: pay/renew subscription automatically via card payment (auto-unfreezes if frozen).
        /// </summary>
        [HttpPost("{id:guid}/subscription/pay-card")]
        [Authorize(Roles = "KitchenOwner")]
        public async Task<IActionResult> PaySubscriptionByCard(Guid id, [FromBody] CardPaymentRequest request)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound();
            if (!IsStrictOwner(kitchen)) return Forbid();

            var (success, message, updated) = await _subscriptionService.PaySubscriptionByCardAsync(id, request);
            if (!success) return BadRequest(new { message });

            return Ok(new { message, kitchen = updated });
        }

        /// <summary>
        /// KitchenOwner-only: toggle kitchen availability (Open / Unavailable).
        /// Blocked if the kitchen is frozen due to unpaid subscription.
        /// </summary>
        [HttpPut("{id:guid}/availability")]
        [Authorize(Roles = "KitchenOwner")]
        public async Task<IActionResult> SetAvailability(Guid id, [FromBody] AvailabilityRequest request)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound(new { message = "Kitchen not found." });
            if (!IsStrictOwner(kitchen)) return Forbid();

            if (kitchen.IsFrozen)
                return BadRequest(new { message = "Your kitchen is frozen due to an unpaid subscription. Please renew your subscription first." });

            kitchen.IsAvailable = request.IsAvailable;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                id = kitchen.Id,
                isAvailable = kitchen.IsAvailable,
                message = kitchen.IsAvailable ? "Kitchen is now open for orders." : "Kitchen is now marked as unavailable."
            });
        }

        [HttpPut("{id:guid}/approve")]
        [Authorize(Roles = "PlatformAdmin")]
        public async Task<IActionResult> ApproveKitchen(Guid id)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound(new { message = "Kitchen not found." });

            var now = DateTime.UtcNow;
            kitchen.ApprovalStatus = KitchenApprovalStatus.Approved;
            kitchen.IsVerified = true;
            kitchen.IsFrozen = false;
            kitchen.IsAvailable = true;
            kitchen.SubscriptionStatus = SubscriptionStatus.Active;
            kitchen.SubscriptionStartDate = now;
            kitchen.SubscriptionEndDate = now.AddDays(30);
            await _context.SaveChangesAsync();

            await _whatsAppBot.SendNotificationAsync(
                null,
                kitchen.WhatsAppNumber,
                "KitchenOwner",
                "KITCHEN_APPROVED",
                $"✅ تهانينا! تمت الموافقة على مطبخك وتفعيل اشتراكك لمدة 30 يوماً.");

            return Ok(new { message = "Kitchen approved successfully.", kitchen });
        }

        [HttpPut("{id:guid}/reject")]
        [Authorize(Roles = "PlatformAdmin")]
        public async Task<IActionResult> RejectKitchen(Guid id)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound(new { message = "Kitchen not found." });

            kitchen.ApprovalStatus = KitchenApprovalStatus.Rejected;
            kitchen.IsVerified = false;
            kitchen.IsAvailable = false;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Kitchen application rejected.", kitchen });
        }

        [HttpPut("{id:guid}/theme")]
        [Authorize(Roles = "KitchenOwner")]
        public async Task<IActionResult> UpdateTheme(Guid id, [FromBody] UpdateThemeRequest request)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound();
            if (!IsStrictOwner(kitchen)) return Forbid();

            kitchen.ThemeConfigJson = request.ThemeConfigJson;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Theme updated successfully", kitchen });
        }

        [HttpPost("{id:guid}/menu")]
        [Authorize(Roles = "KitchenOwner")]
        public async Task<IActionResult> AddMenuItem(Guid id, [FromBody] MenuItem item)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound();
            if (!IsStrictOwner(kitchen)) return Forbid();

            if (item.Price <= 0) return BadRequest(new { message = "Price must be greater than zero." });

            item.Id = Guid.NewGuid();
            item.KitchenId = id;
            item.CategoryId = InputSecurityValidator.SanitizePlain(item.CategoryId, 60);

            _context.MenuItems.Add(item);
            await _context.SaveChangesAsync();

            return Ok(item);
        }

        private Guid? GetCurrentUserId()
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
            return Guid.TryParse(userId, out var parsed) ? parsed : null;
        }

        private bool IsStrictOwner(KitchenProfile kitchen)
        {
            var userId = GetCurrentUserId();
            return userId.HasValue && kitchen.UserId == userId.Value;
        }
    }

    public class AdminCreateKitchenRequest
    {
        public string BusinessName { get; set; } = string.Empty;
        public string? OwnerName { get; set; }
        public string OwnerEmail { get; set; } = string.Empty;
        public string OwnerPassword { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;
        public string? Description { get; set; }
        public string? CuisineType { get; set; }
        public string? City { get; set; }
        public string? District { get; set; }
        public decimal SubscriptionMonthlyFee { get; set; } = 500m;
        public int SubscriptionDays { get; set; } = 30;
    }

    public class AvailabilityRequest
    {
        public bool IsAvailable { get; set; }
    }

    public class UpdateThemeRequest
    {
        public string ThemeConfigJson { get; set; } = string.Empty;
    }
}
