using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Kitchen.Api.Data;
using Kitchen.Api.Models;
using System;
using System.Threading.Tasks;

namespace Kitchen.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class KitchensController : ControllerBase
    {
        private readonly KitchenDbContext _context;

        public KitchensController(KitchenDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll()
        {
            var kitchens = await _context.Kitchens
                .Where(k => k.IsActive)
                .Include(k => k.MenuItems)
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

        [HttpPut("{id:guid}/theme")]
        public async Task<IActionResult> UpdateTheme(Guid id, [FromBody] UpdateThemeRequest request)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound();

            kitchen.ThemeConfigJson = request.ThemeConfigJson;
            await _context.SaveChangesAsync();

            return Ok(new { message = "Theme updated successfully", kitchen });
        }

        [HttpPut("{id:guid}/verify")]
        public async Task<IActionResult> ToggleVerification(Guid id)
        {
            var kitchen = await _context.Kitchens.FindAsync(id);
            if (kitchen == null) return NotFound();

            kitchen.IsVerified = !kitchen.IsVerified;
            await _context.SaveChangesAsync();

            return Ok(new { isVerified = kitchen.IsVerified });
        }
    }

    public class UpdateThemeRequest
    {
        public string ThemeConfigJson { get; set; } = string.Empty;
    }
}
