using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Kitchen.Api.Models
{
    public enum UserRole
    {
        Customer,
        KitchenOwner,
        PlatformAdmin
    }

    public enum KitchenApprovalStatus
    {
        Pending,
        Approved,
        Rejected
    }

    public enum SubscriptionStatus
    {
        Active,
        PendingPayment,
        Expired,
        Frozen
    }

    public enum OrderType
    {
        Immediate,
        ScheduledPreorder,
        RecurringPreorder
    }

    public enum OrderStatus
    {
        PendingApproval,
        AwaitingPayment,
        Confirmed,
        Preparing,
        ReadyForPickup,
        OutForDelivery,
        Delivered,
        Rejected,
        Cancelled
    }

    public enum PaymentMethod
    {
        CashOnDelivery,
        IbanTransfer,
        CreditCardIyzico
    }

    public enum PaymentOption
    {
        Deposit,
        FullAmount
    }

    public enum PaymentStatus
    {
        Pending,
        AwaitingVerification,
        DepositPaid,
        Paid,
        Failed
    }

    public class User
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        [MaxLength(200)]
        public string Email { get; set; } = string.Empty;
        public string PasswordHash { get; set; } = string.Empty;
        [MaxLength(150)]
        public string FullName { get; set; } = string.Empty;
        [MaxLength(40)]
        public string PhoneNumber { get; set; } = string.Empty;
        [MaxLength(40)]
        public string WhatsAppNumber { get; set; } = string.Empty;
        [MaxLength(500)]
        public string DeliveryAddress { get; set; } = string.Empty;
        public string? AvatarUrl { get; set; }
        public UserRole Role { get; set; } = UserRole.Customer;
        [MaxLength(10)]
        public string PreferredLanguage { get; set; } = "ar";
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public class KitchenProfile
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid UserId { get; set; }
        [MaxLength(120)]
        public string Slug { get; set; } = string.Empty;
        public string BusinessNameJson { get; set; } = "{}";
        public string DescriptionJson { get; set; } = "{}";
        [MaxLength(120)]
        public string CuisineType { get; set; } = string.Empty;
        public string LogoUrl { get; set; } = string.Empty;
        public string BannerUrl { get; set; } = string.Empty;
        public string GalleryMediaJson { get; set; } = "[]";
        [MaxLength(40)]
        public string ContactPhone { get; set; } = string.Empty;
        [MaxLength(40)]
        public string WhatsAppNumber { get; set; } = string.Empty;
        [MaxLength(120)]
        public string IbanBankName { get; set; } = string.Empty;
        [MaxLength(80)]
        public string IbanNumber { get; set; } = string.Empty;
        [MaxLength(150)]
        public string IbanAccountHolder { get; set; } = string.Empty;
        [MaxLength(80)]
        public string City { get; set; } = "İstanbul";
        [MaxLength(100)]
        public string District { get; set; } = string.Empty;
        [MaxLength(400)]
        public string AddressDetails { get; set; } = string.Empty;
        public bool AllowsPickup { get; set; } = true;
        public bool ProvidesOwnDelivery { get; set; } = true;
        public double DeliveryRadiusKm { get; set; } = 15;
        [Column(TypeName = "decimal(18,2)")]
        public decimal MinimumOrder { get; set; } = 200;
        [Column(TypeName = "decimal(18,2)")]
        public decimal DeliveryFee { get; set; } = 35;
        public int EstimatedPrepTimeMinutes { get; set; } = 40;
        public int DepositPercentage { get; set; } = 30;
        public string ThemeConfigJson { get; set; } = "{\"primaryColor\":\"#6A2C2E\",\"accentColor\":\"#A45B3D\"}";
        public string WorkingHoursJson { get; set; } = "{}";
        public double Rating { get; set; } = 4.8;
        public int ReviewCount { get; set; } = 0;
        public bool IsVerified { get; set; } = false;
        public KitchenApprovalStatus ApprovalStatus { get; set; } = KitchenApprovalStatus.Pending;
        public bool IsAvailable { get; set; } = true;
        public bool IsActive { get; set; } = true;
        public bool IsFrozen { get; set; } = false;
        public SubscriptionStatus SubscriptionStatus { get; set; } = SubscriptionStatus.Active;
        public DateTime? SubscriptionStartDate { get; set; } = DateTime.UtcNow;
        public DateTime? SubscriptionEndDate { get; set; } = DateTime.UtcNow.AddDays(30);
        [Column(TypeName = "decimal(18,2)")]
        public decimal SubscriptionMonthlyFee { get; set; } = 500m;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public List<MenuItem> MenuItems { get; set; } = new();
    }

    public class MenuItem
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid KitchenId { get; set; }
        [MaxLength(60)]
        public string CategoryId { get; set; } = "main";
        public string NameJson { get; set; } = "{}";
        public string DescriptionJson { get; set; } = "{}";
        [Column(TypeName = "decimal(18,2)")]
        public decimal Price { get; set; }
        [Column(TypeName = "decimal(18,2)")]
        public decimal? DiscountPrice { get; set; }
        public string ImageUrl { get; set; } = string.Empty;
        public bool IsAvailable { get; set; } = true;
        public int? PreparationLeadTimeHours { get; set; }
        public string DietaryTagsJson { get; set; } = "[]";
    }

    public class MasterOrder
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        [MaxLength(40)]
        public string OrderNumber { get; set; } = string.Empty;
        public string CustomerId { get; set; } = string.Empty;
        [MaxLength(150)]
        public string CustomerName { get; set; } = string.Empty;
        [MaxLength(40)]
        public string CustomerPhone { get; set; } = string.Empty;
        [MaxLength(40)]
        public string CustomerWhatsApp { get; set; } = string.Empty;
        [MaxLength(500)]
        public string DeliveryAddress { get; set; } = string.Empty;
        [MaxLength(500)]
        public string DeliveryNotes { get; set; } = string.Empty;
        public PaymentMethod PaymentMethod { get; set; } = PaymentMethod.IbanTransfer;
        public PaymentOption PaymentOption { get; set; } = PaymentOption.Deposit;
        public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Pending;
        public string? PaymentReceiptUrl { get; set; }
        [Column(TypeName = "decimal(18,2)")]
        public decimal DepositAmount { get; set; } = 0;
        [Column(TypeName = "decimal(18,2)")]
        public decimal PaidAmount { get; set; } = 0;
        [Column(TypeName = "decimal(18,2)")]
        public decimal GrandTotal { get; set; }
        public bool CancellationRequested { get; set; } = false;
        [MaxLength(500)]
        public string? CancellationReason { get; set; }
        public DateTime? CancellationRequestedAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAt { get; set; }

        public List<SubOrder> SubOrders { get; set; } = new();
    }

    public class SubOrder
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid MasterOrderId { get; set; }
        public Guid KitchenId { get; set; }
        [MaxLength(200)]
        public string KitchenName { get; set; } = string.Empty;
        public OrderType OrderType { get; set; } = OrderType.Immediate;
        [MaxLength(80)]
        public string? ScheduledDateTime { get; set; }
        [MaxLength(200)]
        public string? RecurringScheduleText { get; set; }
        public OrderStatus Status { get; set; } = OrderStatus.PendingApproval;
        [MaxLength(500)]
        public string? KitchenNotes { get; set; }
        [Column(TypeName = "decimal(18,2)")]
        public decimal Subtotal { get; set; }
        [Column(TypeName = "decimal(18,2)")]
        public decimal DeliveryFee { get; set; }
        [Column(TypeName = "decimal(18,2)")]
        public decimal Total { get; set; }

        public List<OrderItem> Items { get; set; } = new();
    }

    public class OrderItem
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid SubOrderId { get; set; }
        public Guid MenuItemId { get; set; }
        [MaxLength(200)]
        public string ItemName { get; set; } = string.Empty;
        [Column(TypeName = "decimal(18,2)")]
        public decimal UnitPrice { get; set; }
        public int Quantity { get; set; }
        [MaxLength(300)]
        public string SpecialInstructions { get; set; } = string.Empty;
    }

    public class Review
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid? OrderId { get; set; }
        public Guid KitchenId { get; set; }
        public Guid CustomerId { get; set; }
        [MaxLength(150)]
        public string CustomerName { get; set; } = string.Empty;
        public int Rating { get; set; } = 5;
        [MaxLength(1000)]
        public string Comment { get; set; } = string.Empty;
        [MaxLength(600)]
        public string? KitchenReply { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public class WhatsAppNotificationLog
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid? OrderId { get; set; }
        [MaxLength(40)]
        public string RecipientPhone { get; set; } = string.Empty;
        [MaxLength(40)]
        public string RecipientRole { get; set; } = string.Empty;
        [MaxLength(80)]
        public string EventType { get; set; } = string.Empty;
        [MaxLength(2000)]
        public string MessageBody { get; set; } = string.Empty;
        [MaxLength(40)]
        public string DeliveryStatus { get; set; } = "Logged";
        public string? WhatsAppDeepLink { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    public class UserCartItem
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public Guid UserId { get; set; }
        public Guid KitchenId { get; set; }
        [MaxLength(200)]
        public string KitchenName { get; set; } = string.Empty;
        public Guid MenuItemId { get; set; }
        public int Quantity { get; set; } = 1;
        [MaxLength(300)]
        public string SpecialInstructions { get; set; } = string.Empty;
        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }
}
