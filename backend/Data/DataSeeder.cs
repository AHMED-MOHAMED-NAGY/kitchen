using System;
using System.Collections.Generic;
using System.Linq;
using Kitchen.Api.Models;

namespace Kitchen.Api.Data
{
    public static class DataSeeder
    {
        public static void Seed(KitchenDbContext context)
        {
            if (context.Kitchens.Any()) return; // Database already seeded

            // 1. Seed Demo Users
            var adminUser = new User
            {
                Id = Guid.Parse("11111111-1111-1111-1111-111111111111"),
                Email = "admin@matbakh.app",
                FullName = "مدير النظام المركزي",
                PhoneNumber = "+90 555 000 0001",
                Role = UserRole.PlatformAdmin,
                PreferredLanguage = "ar",
                PasswordHash = "$2a$11$w8h67O/e6.y01zKqP/1oV.9NkJ4L9LZbZ8Q.x99y9."
            };

            var kitchenOwner1 = new User
            {
                Id = Guid.Parse("22222222-2222-2222-2222-222222222222"),
                Email = "umsalem@matbakh.app",
                FullName = "الشيف أم سالم",
                PhoneNumber = "+90 535 000 1122",
                Role = UserRole.KitchenOwner,
                PreferredLanguage = "ar",
                PasswordHash = "$2a$11$w8h67O/e6.y01zKqP/1oV.9NkJ4L9LZbZ8Q.x99y9."
            };

            var customerUser = new User
            {
                Id = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                Email = "customer@matbakh.app",
                FullName = "طارق الدوسري",
                PhoneNumber = "+90 552 111 2233",
                Role = UserRole.Customer,
                PreferredLanguage = "ar",
                PasswordHash = "$2a$11$w8h67O/e6.y01zKqP/1oV.9NkJ4L9LZbZ8Q.x99y9."
            };

            context.Users.AddRange(adminUser, kitchenOwner1, customerUser);

            // 2. Seed Kitchen 1: Um Salem
            var kitchen1 = new KitchenProfile
            {
                Id = Guid.Parse("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"),
                UserId = kitchenOwner1.Id,
                Slug = "um-salem-kitchen",
                BusinessNameJson = "{\"ar\":\"مطبخ أم سالم للمأكولات الشامية\",\"en\":\"Um Salem Levantine Home Kitchen\",\"tr\":\"Üm Salem Şam Ev Yemekleri\"}",
                DescriptionJson = "{\"ar\":\"أصالة الطبخ المنزلي بأيدي أم سالم. محاشي ومنسف وكبب طازجة يومياً بنفس حب البيت ونظافته.\",\"en\":\"Authentic Levantine home cooking by Um Salem. Fresh stuffed grape leaves, Mansaf, and Kibbeh.\",\"tr\":\"Üm Salem ellerinden geleneksel anne yemekleri. Günlük taze sarma, içli köfte ve Şam lezzetleri.\"}",
                CuisineType = "Homemade Levantine",
                LogoUrl = "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=300&auto=format&fit=crop&q=80",
                BannerUrl = "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&auto=format&fit=crop&q=80",
                GalleryMediaJson = "[\"https://images.unsplash.com/photo-1544025162-d76694265947?w=600\",\"https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600\"]",
                ContactPhone = "+90 535 000 1122",
                WhatsAppNumber = "+905350001122",
                IbanBankName = "Ziraat Bankası",
                IbanNumber = "TR12 0001 0090 1234 5678 5001",
                IbanAccountHolder = "Fatima Salem Al-Husseini",
                City = "İstanbul",
                District = "Başakşehir",
                AddressDetails = "Başakşehir 1. Kısım, Akasya Cad. No: 14/B",
                AllowsPickup = true,
                ProvidesOwnDelivery = true,
                DeliveryRadiusKm = 12,
                MinimumOrder = 250,
                DeliveryFee = 35,
                EstimatedPrepTimeMinutes = 45,
                ThemeConfigJson = "{\"primaryColor\":\"#059669\",\"accentColor\":\"#d97706\"}",
                Rating = 4.9,
                ReviewCount = 148,
                IsVerified = true,
                IsActive = true
            };

            // Menu Items for Kitchen 1
            kitchen1.MenuItems = new List<MenuItem>
            {
                new MenuItem
                {
                    Id = Guid.NewGuid(),
                    KitchenId = kitchen1.Id,
                    CategoryId = "main",
                    NameJson = "{\"ar\":\"منسف لحم بلدي مع اللبن الجميد\",\"en\":\"Royal Lamb Mansaf with Jameed Sauce\",\"tr\":\"Geleneksel Kuzu Etli Mansaf\"}",
                    DescriptionJson = "{\"ar\":\"لحم خروف طازج مطهو بلبن الجميد الكركي الأصلي، يقدم فوق الأرز الأصفر والمكسرات وخبز الشراك.\",\"en\":\"Tender lamb simmered in authentic Jameed yogurt sauce, served on yellow turmeric rice with nuts.\",\"tr\":\"Hakiki Jameed yoğurdu ile pişirilmiş kuzu eti ve bademli pilav.\"}",
                    Price = 360,
                    DiscountPrice = 320,
                    ImageUrl = "https://images.unsplash.com/photo-1544025162-d76694265947?w=600&auto=format&fit=crop&q=80",
                    IsAvailable = true,
                    PreparationLeadTimeHours = 2,
                    DietaryTagsJson = "[\"halal\",\"traditional\",\"homemade\"]"
                },
                new MenuItem
                {
                    Id = Guid.NewGuid(),
                    KitchenId = kitchen1.Id,
                    CategoryId = "main",
                    NameJson = "{\"ar\":\"صحن محاشي مشكلة (ورق عنب وكوسا)\",\"en\":\"Mixed Stuffed Grape Leaves & Zucchini\",\"tr\":\"Karışık Yaprak Sarma ve Kabak Dolması\"}",
                    DescriptionJson = "{\"ar\":\"ورق عنب محشو بالأرز واللحم المفروم والبهارات الشامية مع ريش اللحم المطهوة بالليمون وزيت الزيتون.\",\"en\":\"Vine leaves and zucchini stuffed with minced meat and rice, slow-cooked in lemon broth.\",\"tr\":\"Zeytinyağlı ve etli yaprak sarma, kabak dolması, limonlu sos eşliğinde.\"}",
                    Price = 240,
                    DiscountPrice = 210,
                    ImageUrl = "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80",
                    IsAvailable = true,
                    DietaryTagsJson = "[\"halal\",\"homemade\"]"
                },
                new MenuItem
                {
                    Id = Guid.NewGuid(),
                    KitchenId = kitchen1.Id,
                    CategoryId = "appetizers",
                    NameJson = "{\"ar\":\"كبة مقلية مقرمشة (دزينة 12 حبة)\",\"en\":\"Crispy Fried Kibbeh (Dozen 12 pcs)\",\"tr\":\"Çıtır Kızarmış İçli Köfte (12 Adet)\"}",
                    DescriptionJson = "{\"ar\":\"كبة برغل شامية محشوة بلحم العجل والصنوبر والمكسرات المحمصة مع بهارات أم سالم السرية.\",\"en\":\"Golden bulgur shells stuffed with seasoned beef, pine nuts, and aromatic spices.\",\"tr\":\"Özel baharatlı kıyma ve ceviz dolgulu çıtır Şam usulü içli köfte.\"}",
                    Price = 280,
                    ImageUrl = "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&auto=format&fit=crop&q=80",
                    IsAvailable = true,
                    DietaryTagsJson = "[\"halal\",\"homemade\"]"
                }
            };

            context.Kitchens.Add(kitchen1);
            context.SaveChanges();
        }
    }
}
