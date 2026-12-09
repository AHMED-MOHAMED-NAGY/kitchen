using System;
using System.IO;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.Tokens;
using Kitchen.Api.Data;
using Kitchen.Api.Hubs;

// 1. Built-in .env parser
LoadEnvironmentVariables();

var builder = WebApplication.CreateBuilder(args);

// 2. Database Connection String from .env or config
var connectionString = Environment.GetEnvironmentVariable("CONNECTION_STRING")
    ?? builder.Configuration.GetConnectionString("DefaultConnection") 
    ?? "Host=localhost;Port=5432;Database=kitchen_db;Username=postgres;Password=postgres";

Console.WriteLine($"[Database] Connecting to PostgreSQL using: {connectionString.Split(';')[0]}");

builder.Services.AddDbContext<KitchenDbContext>(options =>
    options.UseNpgsql(connectionString));

// 3. Real-Time SignalR Engine for Kitchen Order Alarms
builder.Services.AddSignalR();

// 4. JWT Authentication
var jwtSecret = Environment.GetEnvironmentVariable("JWT_SECRET") 
    ?? "super_secret_kitchen_jwt_key_2026_secure_token_matbakh_auth";

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.RequireHttpsMetadata = false;
        options.SaveToken = true;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
            ValidateIssuer = true,
            ValidIssuer = "matbakh.app",
            ValidateAudience = true,
            ValidAudience = "matbakh.app",
            ValidateLifetime = true,
            RequireExpirationTime = false,
            ClockSkew = TimeSpan.Zero
        };
    });

// 5. CORS Configuration to allow frontend Vite app
var corsOrigin = Environment.GetEnvironmentVariable("CORS_ORIGIN") ?? "http://localhost:5173";

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(corsOrigin, "http://localhost:5173", "http://127.0.0.1:5173")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

builder.Services.AddControllers();
builder.Services.AddOpenApi();

var app = builder.Build();

// 5. Ensure Database Created & Seed Initial Data
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<KitchenDbContext>();
    try
    {
        Console.WriteLine("[Database] Initializing and migrating kitchen_db tables...");
        context.Database.EnsureCreated();
        DataSeeder.Seed(context);
        Console.WriteLine("[Database] kitchen_db successfully verified and seeded!");
    }
    catch (Exception ex)
    {
        Console.ForegroundColor = ConsoleColor.Yellow;
        Console.WriteLine($"[Database Warning] Could not connect to PostgreSQL: {ex.Message}. Please check credentials in .env.");
        Console.ResetColor();
    }
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("AllowFrontend");

// Static files support for uploaded images (wwwroot/uploads)
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Map SignalR Alarm Hub
app.MapHub<KitchenAlarmHub>("/hubs/kitchen-alarm");

app.Run();

// Helper method to load .env file
static void LoadEnvironmentVariables()
{
    var currentDir = Directory.GetCurrentDirectory();
    var envPath = Path.Combine(currentDir, ".env");
    if (!File.Exists(envPath))
    {
        envPath = Path.Combine(currentDir, "backend", ".env");
    }

    if (File.Exists(envPath))
    {
        Console.WriteLine($"[Env] Loaded environment variables from: {envPath}");
        foreach (var line in File.ReadAllLines(envPath))
        {
            var trimmed = line.Trim();
            if (string.IsNullOrWhiteSpace(trimmed) || trimmed.StartsWith("#")) continue;

            var parts = trimmed.Split('=', 2);
            if (parts.Length == 2)
            {
                var key = parts[0].Trim();
                var value = parts[1].Trim();
                Environment.SetEnvironmentVariable(key, value);
            }
        }
    }
}
