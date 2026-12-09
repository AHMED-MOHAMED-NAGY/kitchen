using System;
using System.Collections.Generic;

namespace Kitchen.Api.Models
{
    public enum UserRole
    {
        Customer,
        KitchenOwner,
        PlatformAdmin
    }

    public enum OrderType
    {
        Immediate,
        ScheduledPreorder,
        RecurringPreorder
    }

    public enum OrderStatus
    {
        Pending,
        Accepted,
        Preparing,
        ReadyForPickup,
        OutForDelivery,
        Delivered,
        Cancelled
    }

    public enum PaymentMethod
    {
        CashOnDelivery,
        IbanTransfer,
        CreditCardIyzico
    }

    public enum PaymentStatus
    {
        Pending,
        AwaitingVerification,
        Paid,
        Failed
    }

    public class User
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Email { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string PhoneNumber { get; set; } = string.Empty;
        public UserRole Role { get; set; } = UserRole.Customer;
        public string PreferredLanguage { get; set; } = "ar";
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public class KitchenProfile
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid UserId { get; set; }
        public string Slug { get; set; } = string.Empty;
        public string BusinessNameJson { get; set; } = "{}"; // JSON for {ar, en, tr}
        public string DescriptionJson { get; set; } = "{}";
        public string CuisineType { get; set; } = string.Empty;
        public string LogoUrl { get; set; } = string.Empty;
        public string BannerUrl { get; set; } = string.Empty;
        public string GalleryMediaJson { get; set; } = "[]";
        public string ContactPhone { get; set; } = string.Empty;
        public string WhatsAppNumber { get; set; } = string.Empty;
        public string IbanBankName { get; set; } = string.Empty;
        public string IbanNumber { get; set; } = string.Empty;
        public string IbanAccountHolder { get; set; } = string.Empty;
        public string City { get; set; } = "İstanbul";
        public string District { get; set; } = string.Empty;
        public string AddressDetails { get; set; } = string.Empty;
        public bool AllowsPickup { get; set; } = true;
        public bool ProvidesOwnDelivery { get; set; } = true;
        public double DeliveryRadiusKm { get; set; } = 15;
        public decimal MinimumOrder { get; set; } = 200;
        public decimal DeliveryFee { get; set; } = 35;
        public int EstimatedPrepTimeMinutes { get; set; } = 40;
        public string ThemeConfigJson { get; set; } = "{\"primaryColor\":\"#059669\",\"accentColor\":\"#d97706\"}";
        public string WorkingHoursJson { get; set; } = "{}";
        public double Rating { get; set; } = 4.8;
        public int ReviewCount { get; set; } = 0;
        public bool IsVerified { get; set; } = true;
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public List<MenuItem> MenuItems { get; set; } = new();
    }

    public class MenuItem
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid KitchenId { get; set; }
        public string CategoryId { get; set; } = "main";
        public string NameJson { get; set; } = "{}";
        public string DescriptionJson { get; set; } = "{}";
        public decimal Price { get; set; }
        public decimal? DiscountPrice { get; set; }
        public string ImageUrl { get; set; } = string.Empty;
        public bool IsAvailable { get; set; } = true;
        public int? PreparationLeadTimeHours { get; set; }
        public string DietaryTagsJson { get; set; } = "[]";
    }

    public class MasterOrder
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string OrderNumber { get; set; } = string.Empty;
        public string CustomerId { get; set; } = string.Empty;
        public string CustomerName { get; set; } = string.Empty;
        public string CustomerPhone { get; set; } = string.Empty;
        public string DeliveryAddress { get; set; } = string.Empty;
        public string DeliveryNotes { get; set; } = string.Empty;
        public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.IbanTransfer;
        public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Pending;
        public string? PaymentReceiptUrl { get; set; }
        public decimal GrandTotal { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public List<SubOrder> SubOrders { get; set; } = new();
    }

    public class SubOrder
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid MasterOrderId { get; set; }
        public Guid KitchenId { get; set; }
        public string KitchenName { get; set; } = string.Empty;
        public OrderType OrderType { get; set; } = OrderType.Immediate;
        public string? ScheduledDateTime { get; set; }
        public string? RecurringScheduleText { get; set; }
        public OrderStatus Status { get; set; } = OrderStatus.Pending;
        public decimal Subtotal { get; set; }
        public decimal DeliveryFee { get; set; }
        public decimal Total { get; set; }

        public List<OrderItem> Items { get; set; } = new();
    }

    public class OrderItem
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid SubOrderId { get; set; }
        public Guid MenuItemId { get; set; }
        public string ItemName { get; set; } = string.Empty;
        public decimal UnitPrice { get; set; }
        public int Quantity { get; set; }
        public string SpecialInstructions { get; set; } = string.Empty;
    }
}
