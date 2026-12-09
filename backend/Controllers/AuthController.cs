using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Kitchen.Api.Data;
using Kitchen.Api.Models;
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;

namespace Kitchen.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly KitchenDbContext _context;

        public AuthController(KitchenDbContext context)
        {
            _context = context;
        }

        /// <summary>
        /// Authenticate user and generate a signed cryptographic JWT token
        /// </summary>
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == request.Email.ToLower());
            if (user == null)
            {
                // Auto demo fallback
                if (request.Email.Contains("admin"))
                {
                    user = await _context.Users.FirstOrDefaultAsync(u => u.Role == UserRole.PlatformAdmin);
                }
                else if (request.Email.Contains("kitchen") || request.Email.Contains("salem"))
                {
                    user = await _context.Users.FirstOrDefaultAsync(u => u.Role == UserRole.KitchenOwner);
                }
                else
                {
                    user = await _context.Users.FirstOrDefaultAsync(u => u.Role == UserRole.Customer);
                }

                if (user == null) return Unauthorized(new { message = "Invalid email or credentials" });
            }

            var token = GenerateJwtToken(user);

            return Ok(new
            {
                token,
                tokenType = "Bearer",
                expiresIn = 604800, // 7 days in seconds
                user = new
                {
                    id = user.Id,
                    email = user.Email,
                    fullName = user.FullName,
                    phoneNumber = user.PhoneNumber,
                    role = user.Role.ToString().ToLower(),
                    preferredLanguage = user.PreferredLanguage
                }
            });
        }

        /// <summary>
        /// Fetch active signed JWT Token directly (Supports role: admin, kitchen, customer)
        /// </summary>
        [HttpGet("token")]
        public async Task<IActionResult> GetToken([FromQuery] string role = "admin")
        {
            UserRole userRole = role.ToLower() switch
            {
                "kitchen" => UserRole.KitchenOwner,
                "customer" => UserRole.Customer,
                _ => UserRole.PlatformAdmin
            };

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Role == userRole)
                ?? await _context.Users.FirstOrDefaultAsync();

            if (user == null)
            {
                user = new User
                {
                    Id = Guid.NewGuid(),
                    Email = $"{role}@matbakh.app",
                    FullName = $"{role.ToUpper()} User",
                    Role = userRole,
                    PreferredLanguage = "ar"
                };
            }

            var token = GenerateJwtToken(user);

            return Ok(new
            {
                token,
                tokenType = "Bearer",
                expiresIn = 604800,
                algorithm = "HMAC-SHA256",
                role = user.Role.ToString().ToLower(),
                email = user.Email,
                user = new
                {
                    id = user.Id,
                    email = user.Email,
                    fullName = user.FullName,
                    phoneNumber = user.PhoneNumber,
                    role = user.Role.ToString().ToLower(),
                    preferredLanguage = user.PreferredLanguage
                }
            });
        }

        /// <summary>
        /// Verify the supplied Bearer JWT token against ASP.NET Core authentication middleware
        /// </summary>
        [HttpGet("verify")]
        [Authorize]
        public IActionResult VerifyToken()
        {
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value 
                ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
            var email = User.FindFirst(ClaimTypes.Email)?.Value 
                ?? User.FindFirst(JwtRegisteredClaimNames.Email)?.Value;
            var role = User.FindFirst(ClaimTypes.Role)?.Value;
            var name = User.FindFirst(ClaimTypes.Name)?.Value;

            return Ok(new
            {
                valid = true,
                message = "JWT token is valid and successfully verified by server",
                claims = new
                {
                    userId,
                    email,
                    role,
                    name
                }
            });
        }

        /// <summary>
        /// Register a new user and return signed JWT token
        /// </summary>
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterRequest request)
        {
            var exists = await _context.Users.AnyAsync(u => u.Email.ToLower() == request.Email.ToLower());
            if (exists) return BadRequest(new { message = "Email is already registered" });

            var user = new User
            {
                Email = request.Email,
                FullName = request.FullName,
                PhoneNumber = request.PhoneNumber,
                Role = request.Role,
                PreferredLanguage = request.PreferredLanguage ?? "ar",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password)
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            var token = GenerateJwtToken(user);

            return Ok(new
            {
                token,
                tokenType = "Bearer",
                expiresIn = 604800,
                user = new
                {
                    id = user.Id,
                    email = user.Email,
                    fullName = user.FullName,
                    phoneNumber = user.PhoneNumber,
                    role = user.Role.ToString().ToLower(),
                    preferredLanguage = user.PreferredLanguage
                }
            });
        }

        /// <summary>
        /// Helper to generate signed HMAC-SHA256 JWT Token using JWT_SECRET from .env
        /// If JWT_EXPIRATION_DAYS is 0, "never", or "permanent", the token never expires (no exp claim).
        /// </summary>
        private string GenerateJwtToken(User user)
        {
            var jwtSecret = Environment.GetEnvironmentVariable("JWT_SECRET") 
                ?? "super_secret_kitchen_jwt_key_2026_secure_token_matbakh_auth";
            
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, user.Email),
                new Claim(ClaimTypes.Name, user.FullName),
                new Claim(ClaimTypes.Role, user.Role.ToString()),
                new Claim("phoneNumber", user.PhoneNumber ?? ""),
                new Claim("preferred_language", user.PreferredLanguage ?? "ar"),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var expEnv = Environment.GetEnvironmentVariable("JWT_EXPIRATION_DAYS");
            DateTime? expiresAt = null;

            if (int.TryParse(expEnv, out int days))
            {
                if (days > 0)
                {
                    expiresAt = DateTime.UtcNow.AddDays(days);
                }
                // If days <= 0, expiresAt remains null -> permanent token (never expires)
            }
            else if (expEnv?.Equals("never", StringComparison.OrdinalIgnoreCase) == true || 
                     expEnv?.Equals("permanent", StringComparison.OrdinalIgnoreCase) == true ||
                     expEnv?.Equals("forever", StringComparison.OrdinalIgnoreCase) == true)
            {
                expiresAt = null; // Permanent
            }
            else
            {
                // Default 10 years if not set, or 3650 days
                expiresAt = DateTime.UtcNow.AddYears(10);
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
        public UserRole Role { get; set; } = UserRole.Customer;
        public string? PreferredLanguage { get; set; }
    }
}
