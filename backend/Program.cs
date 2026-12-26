using System;
using System.IO;
using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.IdentityModel.Tokens;
using Kitchen.Api.Data;
using Kitchen.Api.Hubs;
using Kitchen.Api.Security;
using Kitchen.Api.Services;

// 1. Built-in .env parser
LoadEnvironmentVariables();

var builder = WebApplication.CreateBuilder(args);

// 2. Database Connection String & Provider (Supports both MSSQL on MonsterASP.NET and PostgreSQL)
var connectionString = Environment.GetEnvironmentVariable("CONNECTION_STRING")
    ?? builder.Configuration.GetConnectionString("DefaultConnection")
    ?? "Host=localhost;Port=5432;Database=kitchen_db;Username=postgres;Password=postgres";

var dbProvider = (Environment.GetEnvironmentVariable("DB_PROVIDER") ?? string.Empty).Trim().ToLowerInvariant();
if (string.IsNullOrEmpty(dbProvider))
{
    dbProvider = connectionString.Contains("Server=", StringComparison.OrdinalIgnoreCase)
        || connectionString.Contains("Data Source=", StringComparison.OrdinalIgnoreCase)
        || connectionString.Contains("Initial Catalog=", StringComparison.OrdinalIgnoreCase)
        ? "mssql"
        : "postgres";
}

Console.WriteLine($"[Database] Provider: {dbProvider.ToUpperInvariant()} | Target: {connectionString.Split(';')[0]}");

builder.Services.AddDbContext<KitchenDbContext>(options =>
{
    if (dbProvider == "mssql" || dbProvider == "sqlserver")
    {
        options.UseSqlServer(connectionString);
    }
    else
    {
        options.UseNpgsql(connectionString);
    }
});

// 3. Modular Services (SignalR, WhatsApp Bot, Payment Gateway, Subscriptions & Auto-Freeze Worker)
builder.Services.AddSignalR();
builder.Services.AddHttpClient();
builder.Services.AddScoped<IWhatsAppBotService, WhatsAppBotService>();
builder.Services.AddScoped<IPaymentGateway, PluggableCardPaymentGateway>();
builder.Services.AddScoped<ISubscriptionService, SubscriptionService>();
builder.Services.AddHostedService<SubscriptionAutoFreezeHostedService>();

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

// 5. CORS Configuration for local Vite dev + GitHub Pages
var corsOrigin = Environment.GetEnvironmentVariable("CORS_ORIGIN") ?? "https://ahmed-mohamed-nagy.github.io";

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                corsOrigin,
                "https://ahmed-mohamed-nagy.github.io",
                "http://localhost:5173",
                "http://127.0.0.1:5173")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

builder.Services.AddControllers()
    .AddJsonOptions(opts =>
    {
        opts.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });
builder.Services.AddOpenApi();

var app = builder.Build();

// 6. Ensure Database Created, Upgrade Schema if Existing, & Seed Initial Data
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<KitchenDbContext>();
    try
    {
        Console.WriteLine("[Database] Initializing database schema...");
        context.Database.EnsureCreated();
        EnsureSchemaUpToDate(context, dbProvider);
        DataSeeder.Seed(context);
        Console.WriteLine("[Database] Database verified and seeded!");
    }
    catch (Exception ex)
    {
        Console.ForegroundColor = ConsoleColor.Yellow;
        Console.WriteLine($"[Database Warning] Could not connect to database: {ex.Message}");
        Console.ResetColor();
    }
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("AllowFrontend");
app.UseMiddleware<XssProtectionMiddleware>();
app.UseStaticFiles();

app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/", () => Results.Ok(new
{
    service = "Matbakh Cloud Kitchen API",
    status = "Healthy",
    databaseProvider = dbProvider,
    version = "2.0.0"
}));

app.MapControllers();
app.MapHub<KitchenAlarmHub>("/hubs/kitchen-alarm");

app.Run();

static void EnsureSchemaUpToDate(KitchenDbContext context, string dbProvider)
{
    if (dbProvider == "mssql" || dbProvider == "sqlserver")
    {
        // Fresh MSSQL databases get the full schema from EnsureCreated().
        return;
    }

    // Idempotent PostgreSQL schema upgrade for existing local databases created before v2.0
    var pgMigrations = new[]
    {
        @"ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""WhatsAppNumber"" character varying(40) NOT NULL DEFAULT '';",
        @"ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""DeliveryAddress"" character varying(500) NOT NULL DEFAULT '';",
        @"ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""AvatarUrl"" text NULL;",

        @"ALTER TABLE ""Kitchens"" ADD COLUMN IF NOT EXISTS ""DepositPercentage"" integer NOT NULL DEFAULT 30;",
        @"ALTER TABLE ""Kitchens"" ADD COLUMN IF NOT EXISTS ""ApprovalStatus"" integer NOT NULL DEFAULT 1;",
        @"ALTER TABLE ""Kitchens"" ADD COLUMN IF NOT EXISTS ""IsAvailable"" boolean NOT NULL DEFAULT TRUE;",
        @"ALTER TABLE ""Kitchens"" ADD COLUMN IF NOT EXISTS ""IsFrozen"" boolean NOT NULL DEFAULT FALSE;",
        @"ALTER TABLE ""Kitchens"" ADD COLUMN IF NOT EXISTS ""SubscriptionStatus"" integer NOT NULL DEFAULT 0;",
        @"ALTER TABLE ""Kitchens"" ADD COLUMN IF NOT EXISTS ""SubscriptionStartDate"" timestamp with time zone NULL;",
        @"ALTER TABLE ""Kitchens"" ADD COLUMN IF NOT EXISTS ""SubscriptionEndDate"" timestamp with time zone NULL;",
        @"ALTER TABLE ""Kitchens"" ADD COLUMN IF NOT EXISTS ""SubscriptionMonthlyFee"" numeric(18,2) NOT NULL DEFAULT 500;",

        @"ALTER TABLE ""MasterOrders"" ADD COLUMN IF NOT EXISTS ""CustomerWhatsApp"" character varying(40) NOT NULL DEFAULT '';",
        @"ALTER TABLE ""MasterOrders"" ADD COLUMN IF NOT EXISTS ""PaymentOption"" integer NOT NULL DEFAULT 0;",
        @"ALTER TABLE ""MasterOrders"" ADD COLUMN IF NOT EXISTS ""DepositAmount"" numeric(18,2) NOT NULL DEFAULT 0;",
        @"ALTER TABLE ""MasterOrders"" ADD COLUMN IF NOT EXISTS ""PaidAmount"" numeric(18,2) NOT NULL DEFAULT 0;",
        @"ALTER TABLE ""MasterOrders"" ADD COLUMN IF NOT EXISTS ""UpdatedAt"" timestamp with time zone NULL;",
        @"ALTER TABLE ""MasterOrders"" ADD COLUMN IF NOT EXISTS ""CancellationRequested"" boolean NOT NULL DEFAULT FALSE;",
        @"ALTER TABLE ""MasterOrders"" ADD COLUMN IF NOT EXISTS ""CancellationReason"" character varying(500) NULL;",
        @"ALTER TABLE ""MasterOrders"" ADD COLUMN IF NOT EXISTS ""CancellationRequestedAt"" timestamp with time zone NULL;",

        @"ALTER TABLE ""SubOrders"" ADD COLUMN IF NOT EXISTS ""KitchenNotes"" character varying(500) NULL;",

        @"CREATE TABLE IF NOT EXISTS ""Reviews"" (
            ""Id"" uuid NOT NULL PRIMARY KEY,
            ""OrderId"" uuid NULL,
            ""KitchenId"" uuid NOT NULL,
            ""CustomerId"" uuid NOT NULL,
            ""CustomerName"" character varying(150) NOT NULL DEFAULT '',
            ""Rating"" integer NOT NULL DEFAULT 5,
            ""Comment"" character varying(1000) NOT NULL DEFAULT '',
            ""KitchenReply"" character varying(600) NULL,
            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT NOW()
        );",

        @"CREATE TABLE IF NOT EXISTS ""WhatsAppNotifications"" (
            ""Id"" uuid NOT NULL PRIMARY KEY,
            ""OrderId"" uuid NULL,
            ""RecipientPhone"" character varying(40) NOT NULL DEFAULT '',
            ""RecipientRole"" character varying(40) NOT NULL DEFAULT '',
            ""EventType"" character varying(80) NOT NULL DEFAULT '',
            ""MessageBody"" character varying(2000) NOT NULL DEFAULT '',
            ""DeliveryStatus"" character varying(40) NOT NULL DEFAULT 'Logged',
            ""WhatsAppDeepLink"" text NULL,
            ""CreatedAt"" timestamp with time zone NOT NULL DEFAULT NOW()
        );",

        @"CREATE TABLE IF NOT EXISTS ""UserCartItems"" (
            ""Id"" uuid NOT NULL PRIMARY KEY,
            ""UserId"" uuid NOT NULL,
            ""KitchenId"" uuid NOT NULL,
            ""KitchenName"" character varying(200) NOT NULL DEFAULT '',
            ""MenuItemId"" uuid NOT NULL,
            ""Quantity"" integer NOT NULL DEFAULT 1,
            ""SpecialInstructions"" character varying(300) NOT NULL DEFAULT '',
            ""UpdatedAt"" timestamp with time zone NOT NULL DEFAULT NOW()
        );"
    };

    foreach (var sql in pgMigrations)
    {
        context.Database.ExecuteSqlRaw(sql);
    }

    // Ensure seeded demo accounts have valid BCrypt hash for Matbakh@2026 if they had the old placeholder hash
    var oldDemoUsers = context.Users.Where(u => u.PasswordHash.Length < 55).ToList();
    if (oldDemoUsers.Count > 0)
    {
        var freshHash = BCrypt.Net.BCrypt.HashPassword("Matbakh@2026");
        foreach (var u in oldDemoUsers)
        {
            u.PasswordHash = freshHash;
        }
        context.SaveChanges();
    }
}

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
