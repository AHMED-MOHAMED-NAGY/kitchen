using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Kitchen.Api.Data;
using Kitchen.Api.Models;
using Kitchen.Api.Security;
using Kitchen.Api.Services;
using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace Kitchen.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class KitchensController : ControllerBase
    {
        private readonly KitchenDbContext _context;
        private readonly IWhatsAppBotService _whatsAppBot;

        public KitchensController(KitchenDbContext context, IWhatsAppBotService whatsAppBot)
        {
            _context = context;
            _whatsAppBot = whatsAppBot;
        }

        /// <summary>
        /// Public marketplace listing: returns only Admin-approved active kitchens.
        /// </summary>
        [HttpGet]
        public async Task<IActionResult> GetApproved()
        {
            var kitchens = await _context.Kitchens
                .Where(k => k.IsActive && k.ApprovalStatus == KitchenApprovalStatus.Approved)
                .Include(k => k.MenuItems)
                .OrderByDescending(k => k.IsAvailable)
                .ThenByDescending(k => k.Rating)
                .ToListAsync();

            return Ok(kitchens);
        }

        /// <summary>
        /// Admin-only listing: returns all kitchens including Pending and Rejected applications.
        /// </summary>
        [HttpGet("all")]
        [Authorize(Roles = "PlatformAdmin")]
        public async Task<IActionResult> GetAllForAdmin()
        {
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
        /// Kitchen owner (or Admin) toggles kitchen availability (Open / Unavailable).
        /// When unavailable, customers cannot add items or place orders from this kitchen.
        /// </summary>
        [HttpPut("{id:guid}/availability")]
        [Authorize(Roles = "KitchenOwner,PlatformAdmin")]
        public async Task<IActionResult> SetAvailability(Guid id, [FromBody] AvailabilityRequest request)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound(new { message = "Kitchen not found." });

            if (!IsOwnerOrAdmin(kitchen)) return Forbid();

            kitchen.IsAvailable = request.IsAvailable;
            await _context.SaveChangesAsync();

            return Ok(new
            {
                id = kitchen.Id,
                isAvailable = kitchen.IsAvailable,
                message = kitchen.IsAvailable ? "Kitchen is now open for orders." : "Kitchen is now marked as unavailable."
            });
        }

        /// <summary>
        /// Admin-only: approve a pending kitchen application.
        /// </summary>
        [HttpPut("{id:guid}/approve")]
        [Authorize(Roles = "PlatformAdmin")]
        public async Task<IActionResult> ApproveKitchen(Guid id)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound(new { message = "Kitchen not found." });

            kitchen.ApprovalStatus = KitchenApprovalStatus.Approved;
            kitchen.IsVerified = true;
            kitchen.IsAvailable = true;
            await _context.SaveChangesAsync();

            await _whatsAppBot.SendNotificationAsync(
                null,
                kitchen.WhatsAppNumber,
                "KitchenOwner",
                "KITCHEN_APPROVED",
                $"✅ تهانينا! تمت الموافقة على مطبخك وتفعيله في منصة مطبخ. يمكنك الآن استقبال الطلبات.");

            return Ok(new { message = "Kitchen approved successfully.", kitchen });
        }

        /// <summary>
        /// Admin-only: reject a pending kitchen application.
        /// </summary>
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
        [Authorize(Roles = "KitchenOwner,PlatformAdmin")]
        public async Task<IActionResult> UpdateTheme(Guid id, [FromBody] UpdateThemeRequest request)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound();
            if (!IsOwnerOrAdmin(kitchen)) return Forbid();

            kitchen.ThemeConfigJson = request.ThemeConfigJson;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Theme updated successfully", kitchen });
        }

        [HttpPost("{id:guid}/menu")]
        [Authorize(Roles = "KitchenOwner,PlatformAdmin")]
        public async Task<IActionResult> AddMenuItem(Guid id, [FromBody] MenuItem item)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound();
            if (!IsOwnerOrAdmin(kitchen)) return Forbid();

            if (item.Price <= 0) return BadRequest(new { message = "Price must be greater than zero." });

            item.Id = Guid.NewGuid();
            item.KitchenId = id;
            item.CategoryId = InputSecurityValidator.SanitizePlain(item.CategoryId, 60);

            _context.MenuItems.Add(item);
            await _context.SaveChangesAsync();

            return Ok(item);
        }

        private bool IsOwnerOrAdmin(KitchenProfile kitchen)
        {
            if (User.IsInRole(UserRole.PlatformAdmin.ToString())) return true;
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return Guid.TryParse(userId, out var parsed) && kitchen.UserId == parsed;
        }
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
