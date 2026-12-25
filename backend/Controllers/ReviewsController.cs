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
using System.Threading.Tasks;

namespace Kitchen.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReviewsController : ControllerBase
    {
        private readonly KitchenDbContext _context;
        private readonly IWhatsAppBotService _whatsAppBot;

        public ReviewsController(KitchenDbContext context, IWhatsAppBotService whatsAppBot)
        {
            _context = context;
            _whatsAppBot = whatsAppBot;
        }

        [HttpGet]
        public async Task<IActionResult> GetReviews([FromQuery] Guid? kitchenId)
        {
            var query = _context.Reviews.AsQueryable();
            if (kitchenId.HasValue)
                query = query.Where(r => r.KitchenId == kitchenId.Value);

            var reviews = await query.OrderByDescending(r => r.CreatedAt).ToListAsync();
            return Ok(reviews);
        }

        [HttpPost]
        [Authorize]
        public async Task<IActionResult> CreateReview([FromBody] CreateReviewRequest request)
        {
            if (request.Rating < 1 || request.Rating > 5)
                return BadRequest(new { message = "Rating must be between 1 and 5 stars." });

            if (string.IsNullOrWhiteSpace(request.Comment) || request.Comment.Trim().Length < 3)
                return BadRequest(new { message = "Review comment must be at least 3 characters." });

            if (InputSecurityValidator.ContainsDangerousPayload(request.Comment))
                return BadRequest(new { message = "Unsafe HTML or script content detected in review." });

            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
            if (!Guid.TryParse(userIdStr, out var userId))
                return Unauthorized();

            var user = await _context.Users.FindAsync(userId);
            var kitchen = await _context.Kitchens.FindAsync(request.KitchenId);
            if (kitchen == null) return NotFound(new { message = "Kitchen not found." });

            var review = new Review
            {
                OrderId = request.OrderId,
                KitchenId = request.KitchenId,
                CustomerId = userId,
                CustomerName = user?.FullName ?? "Customer",
                Rating = request.Rating,
                Comment = InputSecurityValidator.SanitizePlain(request.Comment, 1000),
                CreatedAt = DateTime.UtcNow
            };

            _context.Reviews.Add(review);
            await _context.SaveChangesAsync();

            // Recalculate kitchen average rating
            var kitchenReviews = await _context.Reviews
                .Where(r => r.KitchenId == request.KitchenId)
                .ToListAsync();
            kitchen.ReviewCount = kitchenReviews.Count;
            kitchen.Rating = Math.Round(kitchenReviews.Average(r => r.Rating), 1);
            await _context.SaveChangesAsync();

            await _whatsAppBot.SendNotificationAsync(
                request.OrderId,
                kitchen.WhatsAppNumber,
                "KitchenOwner",
                "NEW_REVIEW",
                $"⭐ تقييم جديد ({review.Rating}/5) من {review.CustomerName}: \"{review.Comment}\"");

            return Ok(review);
        }
    }

    public class CreateReviewRequest
    {
        public Guid? OrderId { get; set; }
        public Guid KitchenId { get; set; }
        public int Rating { get; set; } = 5;
        public string Comment { get; set; } = string.Empty;
    }
}
