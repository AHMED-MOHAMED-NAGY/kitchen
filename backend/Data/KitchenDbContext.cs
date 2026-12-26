using Microsoft.EntityFrameworkCore;
using Kitchen.Api.Models;

namespace Kitchen.Api.Data
{
    public class KitchenDbContext : DbContext
    {
        public KitchenDbContext(DbContextOptions<KitchenDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users => Set<User>();
        public DbSet<KitchenProfile> Kitchens => Set<KitchenProfile>();
        public DbSet<MenuItem> MenuItems => Set<MenuItem>();
        public DbSet<MasterOrder> MasterOrders => Set<MasterOrder>();
        public DbSet<SubOrder> SubOrders => Set<SubOrder>();
        public DbSet<OrderItem> OrderItems => Set<OrderItem>();
        public DbSet<Review> Reviews => Set<Review>();
        public DbSet<WhatsAppNotificationLog> WhatsAppNotifications => Set<WhatsAppNotificationLog>();
        public DbSet<UserCartItem> UserCartItems => Set<UserCartItem>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>()
                .HasIndex(u => u.Email)
                .IsUnique();

            modelBuilder.Entity<KitchenProfile>()
                .HasIndex(k => k.Slug)
                .IsUnique();

            modelBuilder.Entity<MasterOrder>()
                .HasIndex(o => o.OrderNumber)
                .IsUnique();
        }
    }
}
