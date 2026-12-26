using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Kitchen.Api.Data;
using Kitchen.Api.Models;
using Kitchen.Api.Security;
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace Kitchen.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class CartController : ControllerBase
    {
        private readonly KitchenDbContext _context;

        public CartController(KitchenDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetMyCart()
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue) return Unauthorized();

            var cartEntries = await _context.UserCartItems
                .Where(c => c.UserId == userId.Value)
                .OrderBy(c => c.UpdatedAt)
                .ToListAsync();

            var menuItemIds = cartEntries.Select(c => c.MenuItemId).ToList();
            var menuItems = await _context.MenuItems
                .Where(m => menuItemIds.Contains(m.Id))
                .ToDictionaryAsync(m => m.Id);

            var result = cartEntries
                .Where(c => menuItems.ContainsKey(c.MenuItemId))
                .Select(c => new
                {
                    id = c.Id,
                    kitchenId = c.KitchenId,
                    kitchenName = c.KitchenName,
                    quantity = c.Quantity,
                    specialInstructions = c.SpecialInstructions,
                    menuItem = menuItems[c.MenuItemId]
                });

            return Ok(result);
        }

        [HttpPost("items")]
        public async Task<IActionResult> AddToCart([FromBody] AddCartItemRequest request)
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue) return Unauthorized();

            var kitchen = await _context.Kitchens
                .Include(k => k.MenuItems)
                .FirstOrDefaultAsync(k => k.Id == request.KitchenId);

            if (kitchen == null || kitchen.ApprovalStatus != KitchenApprovalStatus.Approved || kitchen.IsFrozen)
                return BadRequest(new { message = "Selected kitchen is not available." });

            if (!kitchen.IsAvailable)
                return BadRequest(new { message = "This kitchen is currently closed and cannot accept items." });

            var menuItem = kitchen.MenuItems.FirstOrDefault(m => m.Id == request.MenuItemId);
            if (menuItem == null || !menuItem.IsAvailable)
                return BadRequest(new { message = "Menu item is not available." });

            var existingItems = await _context.UserCartItems
                .Where(c => c.UserId == userId.Value)
                .ToListAsync();

            // Enforce single-kitchen cart per user account
            if (existingItems.Count > 0 && existingItems[0].KitchenId != kitchen.Id)
            {
                if (!request.ReplaceKitchen)
                {
                    return Conflict(new
                    {
                        code = "DIFFERENT_KITCHEN",
                        message = "Your cart contains items from another kitchen. Confirm to clear and switch kitchens."
                    });
                }

                _context.UserCartItems.RemoveRange(existingItems);
                existingItems.Clear();
            }

            var existingSameItem = existingItems.FirstOrDefault(c => c.MenuItemId == menuItem.Id);
            if (existingSameItem != null)
            {
                existingSameItem.Quantity = Math.Min(50, existingSameItem.Quantity + Math.Max(1, request.Quantity));
                existingSameItem.UpdatedAt = DateTime.UtcNow;
            }
            else
            {
                _context.UserCartItems.Add(new UserCartItem
                {
                    UserId = userId.Value,
                    KitchenId = kitchen.Id,
                    KitchenName = InputSecurityValidator.SanitizePlain(request.KitchenName, 200),
                    MenuItemId = menuItem.Id,
                    Quantity = Math.Clamp(request.Quantity, 1, 50),
                    SpecialInstructions = InputSecurityValidator.SanitizePlain(request.SpecialInstructions, 300),
                    UpdatedAt = DateTime.UtcNow
                });
            }

            await _context.SaveChangesAsync();
            return await GetMyCart();
        }

        [HttpPut("items/{id:guid}")]
        public async Task<IActionResult> UpdateQuantity(Guid id, [FromBody] UpdateCartQtyRequest request)
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue) return Unauthorized();

            var item = await _context.UserCartItems
                .FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId.Value);

            if (item == null) return NotFound();

            if (request.Quantity <= 0)
            {
                _context.UserCartItems.Remove(item);
            }
            else
            {
                item.Quantity = Math.Min(50, request.Quantity);
                item.UpdatedAt = DateTime.UtcNow;
            }

            await _context.SaveChangesAsync();
            return await GetMyCart();
        }

        [HttpDelete("items/{id:guid}")]
        public async Task<IActionResult> RemoveItem(Guid id)
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue) return Unauthorized();

            var item = await _context.UserCartItems
                .FirstOrDefaultAsync(c => c.Id == id && c.UserId == userId.Value);

            if (item != null)
            {
                _context.UserCartItems.Remove(item);
                await _context.SaveChangesAsync();
            }

            return await GetMyCart();
        }

        [HttpDelete]
        public async Task<IActionResult> ClearCart()
        {
            var userId = GetCurrentUserId();
            if (!userId.HasValue) return Unauthorized();

            var items = await _context.UserCartItems
                .Where(c => c.UserId == userId.Value)
                .ToListAsync();

            _context.UserCartItems.RemoveRange(items);
            await _context.SaveChangesAsync();

            return Ok(Array.Empty<object>());
        }

        private Guid? GetCurrentUserId()
        {
            var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
            return Guid.TryParse(sub, out var id) ? id : null;
        }
    }

    public class AddCartItemRequest
    {
        public Guid KitchenId { get; set; }
        public string KitchenName { get; set; } = string.Empty;
        public Guid MenuItemId { get; set; }
        public int Quantity { get; set; } = 1;
        public string? SpecialInstructions { get; set; }
        public bool ReplaceKitchen { get; set; } = false;
    }

    public class UpdateCartQtyRequest
    {
        public int Quantity { get; set; }
    }
}
