using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Kitchen.Api.Data;
using Kitchen.Api.Models;
using Kitchen.Api.Security;
using Kitchen.Api.Services;
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace Kitchen.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly KitchenDbContext _context;
        private readonly IWhatsAppBotService _whatsAppBot;

        public AuthController(KitchenDbContext context, IWhatsAppBotService whatsAppBot)
        {
            _context = context;
            _whatsAppBot = whatsAppBot;
        }

        /// <summary>
        /// Unified single login endpoint: validates credentials strictly against the database
        /// and resolves the user's role (Customer, KitchenOwner, or PlatformAdmin) on the server.
        /// </summary>
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            var (emailOk, emailErr) = InputSecurityValidator.ValidateEmail(request.Email);
            if (!emailOk) return BadRequest(new { message = emailErr });

            if (string.IsNullOrWhiteSpace(request.Password) || request.Password.Length < 6)
                return BadRequest(new { message = "Password is required (minimum 6 characters)." });

            var normalizedEmail = request.Email.Trim().ToLowerInvariant();
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);

            if (user == null || string.IsNullOrWhiteSpace(user.PasswordHash))
                return Unauthorized(new { message = "Invalid email or password." });

            bool passwordValid;
            try
            {
                passwordValid = BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash);
            }
            catch
            {
                passwordValid = false;
            }

            if (!passwordValid)
                return Unauthorized(new { message = "Invalid email or password." });

            var ownedKitchen = user.Role == UserRole.KitchenOwner
                ? await _context.Kitchens.FirstOrDefaultAsync(k => k.UserId == user.Id)
                : null;

            var token = GenerateJwtToken(user);

            return Ok(new
            {
                token,
                tokenType = "Bearer",
                expiresIn = 604800,
                user = MapUserDto(user, ownedKitchen)
            });
        }

        /// <summary>
        /// Register a new Customer or submit a new Kitchen application (which requires Admin approval).
        /// Self-registering as PlatformAdmin is strictly forbidden.
        /// </summary>
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            var (emailOk, emailErr) = InputSecurityValidator.ValidateEmail(request.Email);
            if (!emailOk) return BadRequest(new { message = emailErr });

            var (passOk, passErr) = InputSecurityValidator.ValidatePassword(request.Password);
            if (!passOk) return BadRequest(new { message = passErr });

            var (phoneOk, phoneErr) = InputSecurityValidator.ValidatePhone(request.PhoneNumber);
            if (!phoneOk) return BadRequest(new { message = phoneErr });

            if (string.IsNullOrWhiteSpace(request.FullName) || request.FullName.Trim().Length < 2)
                return BadRequest(new { message = "Full name must be at least 2 characters." });

            if (InputSecurityValidator.ContainsDangerousPayload(request.FullName) ||
                InputSecurityValidator.ContainsDangerousPayload(request.DeliveryAddress) ||
                InputSecurityValidator.ContainsDangerousPayload(request.KitchenBusinessName))
                return BadRequest(new { message = "Potentially unsafe characters detected in input." });

            var normalizedEmail = request.Email.Trim().ToLowerInvariant();
            if (await _context.Users.AnyAsync(u => u.Email.ToLower() == normalizedEmail))
                return Conflict(new { message = "Email is already registered." });

            // Never allow public self-registration as PlatformAdmin
            var assignedRole = request.ApplyAsKitchen ? UserRole.KitchenOwner : UserRole.Customer;

            var user = new User
            {
                Email = normalizedEmail,
                FullName = InputSecurityValidator.SanitizePlain(request.FullName, 150),
                PhoneNumber = InputSecurityValidator.SanitizePlain(request.PhoneNumber, 40),
                WhatsAppNumber = InputSecurityValidator.SanitizePlain(
                    string.IsNullOrWhiteSpace(request.WhatsAppNumber) ? request.PhoneNumber : request.WhatsAppNumber, 40),
                DeliveryAddress = InputSecurityValidator.SanitizePlain(request.DeliveryAddress, 500),
                Role = assignedRole,
                PreferredLanguage = string.IsNullOrWhiteSpace(request.PreferredLanguage) ? "ar" : request.PreferredLanguage,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password)
            };

            _context.Users.Add(user);

            KitchenProfile? createdKitchen = null;
            if (request.ApplyAsKitchen)
            {
                var businessName = InputSecurityValidator.SanitizePlain(
                    string.IsNullOrWhiteSpace(request.KitchenBusinessName) ? user.FullName : request.KitchenBusinessName, 120);
                var slugBase = Regex.Replace(businessName.ToLowerInvariant(), @"[^a-z0-9]+", "-").Trim('-');
                if (string.IsNullOrWhiteSpace(slugBase)) slugBase = "kitchen";
                var uniqueSlug = $"{slugBase}-{Random.Shared.Next(1000, 9999)}";

                createdKitchen = new KitchenProfile
                {
                    UserId = user.Id,
                    Slug = uniqueSlug,
                    BusinessNameJson = System.Text.Json.JsonSerializer.Serialize(new { ar = businessName, en = businessName, tr = businessName }),
                    DescriptionJson = System.Text.Json.JsonSerializer.Serialize(new
                    {
                        ar = InputSecurityValidator.SanitizePlain(request.KitchenDescription ?? "مطبخ منزلي جديد بانتظار موافقة الإدارة", 400),
                        en = InputSecurityValidator.SanitizePlain(request.KitchenDescription ?? "New home kitchen awaiting admin approval", 400),
                        tr = InputSecurityValidator.SanitizePlain(request.KitchenDescription ?? "Yönetici onayı bekleyen yeni ev mutfağı", 400)
                    }),
                    CuisineType = InputSecurityValidator.SanitizePlain(request.CuisineType ?? "Homemade", 100),
                    ContactPhone = user.PhoneNumber,
                    WhatsAppNumber = user.WhatsAppNumber,
                    City = InputSecurityValidator.SanitizePlain(request.City ?? "İstanbul", 80),
                    District = InputSecurityValidator.SanitizePlain(request.District ?? "", 100),
                    AddressDetails = user.DeliveryAddress,
                    LogoUrl = "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=300&auto=format&fit=crop&q=80",
                    BannerUrl = "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&auto=format&fit=crop&q=80",
                    IsVerified = false,
                    ApprovalStatus = KitchenApprovalStatus.Pending,
                    IsAvailable = false,
                    IsActive = true
                };
                _context.Kitchens.Add(createdKitchen);
            }

            await _context.SaveChangesAsync();

            if (createdKitchen != null)
            {
                var admin = await _context.Users.FirstOrDefaultAsync(u => u.Role == UserRole.PlatformAdmin);
                if (admin != null)
                {
                    await _whatsAppBot.SendNotificationAsync(
                        null,
                        admin.WhatsAppNumber,
                        "PlatformAdmin",
                        "KITCHEN_APPLICATION_RECEIVED",
                        $"🔔 طلب تسجيل مطبخ جديد بانتظار الموافقة: {user.FullName} ({user.PhoneNumber}). يرجى المراجعة في لوحة الإدارة.");
                }
            }

            var token = GenerateJwtToken(user);

            return Ok(new
            {
                token,
                tokenType = "Bearer",
                expiresIn = 604800,
                message = request.ApplyAsKitchen
                    ? "Kitchen application submitted. Your kitchen will appear publicly once approved by Platform Admin."
                    : "Account created successfully.",
                user = MapUserDto(user, createdKitchen)
            });
        }

        [HttpGet("me")]
        [Authorize]
        public async Task<IActionResult> GetProfile()
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            var user = await _context.Users.FindAsync(userId.Value);
            if (user == null) return NotFound();

            var ownedKitchen = user.Role == UserRole.KitchenOwner
                ? await _context.Kitchens.FirstOrDefaultAsync(k => k.UserId == user.Id)
                : null;

            return Ok(MapUserDto(user, ownedKitchen));
        }

        [HttpPut("profile")]
        [Authorize]
        public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest request)
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            var user = await _context.Users.FindAsync(userId.Value);
            if (user == null) return NotFound();

            if (!string.IsNullOrWhiteSpace(request.FullName))
            {
                if (request.FullName.Trim().Length < 2)
                    return BadRequest(new { message = "Full name must be at least 2 characters." });
                user.FullName = InputSecurityValidator.SanitizePlain(request.FullName, 150);
            }

            if (!string.IsNullOrWhiteSpace(request.PhoneNumber))
            {
                var (phoneOk, phoneErr) = InputSecurityValidator.ValidatePhone(request.PhoneNumber);
                if (!phoneOk) return BadRequest(new { message = phoneErr });
                user.PhoneNumber = InputSecurityValidator.SanitizePlain(request.PhoneNumber, 40);
            }

            if (!string.IsNullOrWhiteSpace(request.WhatsAppNumber))
            {
                var (waOk, waErr) = InputSecurityValidator.ValidatePhone(request.WhatsAppNumber);
                if (!waOk) return BadRequest(new { message = waErr });
                user.WhatsAppNumber = InputSecurityValidator.SanitizePlain(request.WhatsAppNumber, 40);
            }

            if (request.DeliveryAddress != null)
                user.DeliveryAddress = InputSecurityValidator.SanitizePlain(request.DeliveryAddress, 500);

            if (!string.IsNullOrWhiteSpace(request.PreferredLanguage) &&
                new[] { "ar", "en", "tr" }.Contains(request.PreferredLanguage))
            {
                user.PreferredLanguage = request.PreferredLanguage;
            }

            await _context.SaveChangesAsync();

            var ownedKitchen = user.Role == UserRole.KitchenOwner
                ? await _context.Kitchens.FirstOrDefaultAsync(k => k.UserId == user.Id)
                : null;

            return Ok(new { message = "Profile updated successfully.", user = MapUserDto(user, ownedKitchen) });
        }

        [HttpPut("change-password")]
        [Authorize]
        public async Task<IActionResult> ChangePassword([FromBody] ChangePasswordRequest request)
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            var user = await _context.Users.FindAsync(userId.Value);
            if (user == null) return NotFound();

            if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword ?? string.Empty, user.PasswordHash))
                return BadRequest(new { message = "Current password is incorrect." });

            var (passOk, passErr) = InputSecurityValidator.ValidatePassword(request.NewPassword);
            if (!passOk) return BadRequest(new { message = passErr });

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Password changed successfully." });
        }

        private Guid? GetCurrentUserId()
        {
            var sub = User.FindFirst(ClaimTypes.NameIdentifier)?.Value
                ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
            return Guid.TryParse(sub, out var id) ? id : null;
        }

        private static object MapUserDto(User user, KitchenProfile? kitchen) => new
        {
            id = user.Id,
            email = user.Email,
            fullName = user.FullName,
            phoneNumber = user.PhoneNumber,
            whatsAppNumber = user.WhatsAppNumber,
            deliveryAddress = user.DeliveryAddress,
            avatarUrl = user.AvatarUrl,
            role = user.Role switch
            {
                UserRole.PlatformAdmin => "admin",
                UserRole.KitchenOwner => "kitchen",
                _ => "customer"
            },
            preferredLanguage = user.PreferredLanguage,
            kitchenId = kitchen?.Id,
            kitchenApprovalStatus = kitchen?.ApprovalStatus.ToString()
        };

        private string GenerateJwtToken(User user)
        {
            var jwtSecret = Environment.GetEnvironmentVariable("JWT_SECRET")
                ?? "super_secret_kitchen_jwt_key_2026_secure_token_matbakh_auth";

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, user.Email),
                new Claim(ClaimTypes.Name, user.FullName),
                new Claim(ClaimTypes.Role, user.Role.ToString()),
                new Claim("phoneNumber", user.PhoneNumber ?? ""),
                new Claim("preferred_language", user.PreferredLanguage ?? "ar"),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var expEnv = Environment.GetEnvironmentVariable("JWT_EXPIRATION_DAYS");
            DateTime? expiresAt = DateTime.UtcNow.AddDays(7);

            if (int.TryParse(expEnv, out int days))
            {
                expiresAt = days > 0 ? DateTime.UtcNow.AddDays(days) : null;
            }
            else if (expEnv?.Equals("never", StringComparison.OrdinalIgnoreCase) == true)
            {
                expiresAt = null;
            }

            var token = new JwtSecurityToken(
                issuer: "matbakh.app",
                audience: "matbakh.app",
                claims: claims,
                expires: expiresAt,
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }

    public class LoginRequest
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class RegisterRequest
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;
        public string? WhatsAppNumber { get; set; }
        public string? DeliveryAddress { get; set; }
        public string? PreferredLanguage { get; set; }
        public bool ApplyAsKitchen { get; set; } = false;
        public string? KitchenBusinessName { get; set; }
        public string? KitchenDescription { get; set; }
        public string? CuisineType { get; set; }
        public string? City { get; set; }
        public string? District { get; set; }
    }

    public class UpdateProfileRequest
    {
        public string? FullName { get; set; }
        public string? PhoneNumber { get; set; }
        public string? WhatsAppNumber { get; set; }
        public string? DeliveryAddress { get; set; }
        public string? PreferredLanguage { get; set; }
    }

    public class ChangePasswordRequest
    {
        public string CurrentPassword { get; set; } = string.Empty;
        public string NewPassword { get; set; } = string.Empty;
    }
}
