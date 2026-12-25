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
            if (context.Users.Any()) return;

            var defaultHash = BCrypt.Net.BCrypt.HashPassword("Matbakh@2026");

            var adminUser = new User
            {
                Id = Guid.Parse("11111111-1111-1111-1111-111111111111"),
                Email = "admin@matbakh.app",
                FullName = "مدير النظام المركزي",
                PhoneNumber = "+905550000001",
                WhatsAppNumber = "+905550000001",
                DeliveryAddress = "İstanbul, Türkiye",
                Role = UserRole.PlatformAdmin,
                PreferredLanguage = "ar",
                PasswordHash = defaultHash
            };

            var kitchenOwner1 = new User
            {
                Id = Guid.Parse("22222222-2222-2222-2222-222222222222"),
                Email = "umsalem@matbakh.app",
                FullName = "الشيف أم سالم",
                PhoneNumber = "+905350001122",
                WhatsAppNumber = "+905350001122",
                DeliveryAddress = "Başakşehir 1. Kısım, İstanbul",
                Role = UserRole.KitchenOwner,
                PreferredLanguage = "ar",
                PasswordHash = defaultHash
            };

            var kitchenOwner2 = new User
            {
                Id = Guid.Parse("44444444-4444-4444-4444-444444444444"),
                Email = "anadolu@matbakh.app",
                FullName = "الشيف عائشة - الأناضول",
                PhoneNumber = "+905360003344",
                WhatsAppNumber = "+905360003344",
                DeliveryAddress = "Kadıköy, İstanbul",
                Role = UserRole.KitchenOwner,
                PreferredLanguage = "tr",
                PasswordHash = defaultHash
            };

            var pendingKitchenOwner = new User
            {
                Id = Guid.Parse("55555555-5555-5555-5555-555555555555"),
                Email = "newchef@matbakh.app",
                FullName = "مطبخ النخبة الحلبي",
                PhoneNumber = "+905370005566",
                WhatsAppNumber = "+905370005566",
                DeliveryAddress = "Fatih, İstanbul",
                Role = UserRole.KitchenOwner,
                PreferredLanguage = "ar",
                PasswordHash = defaultHash
            };

            var customerUser = new User
            {
                Id = Guid.Parse("33333333-3333-3333-3333-333333333333"),
                Email = "customer@matbakh.app",
                FullName = "طارق الدوسري",
                PhoneNumber = "+905521112233",
                WhatsAppNumber = "+905521112233",
                DeliveryAddress = "Başakşehir 2. Etap, Blok C4, Daire 12, İstanbul",
                Role = UserRole.Customer,
                PreferredLanguage = "ar",
                PasswordHash = defaultHash
            };

            context.Users.AddRange(adminUser, kitchenOwner1, kitchenOwner2, pendingKitchenOwner, customerUser);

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
                ContactPhone = "+905350001122",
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
                DepositPercentage = 30,
                ThemeConfigJson = "{\"primaryColor\":\"#6A2C2E\",\"accentColor\":\"#D9BF77\"}",
                Rating = 4.9,
                ReviewCount = 2,
                IsVerified = true,
                ApprovalStatus = KitchenApprovalStatus.Approved,
                IsAvailable = true,
                IsActive = true
            };

            kitchen1.MenuItems = new List<MenuItem>
            {
                new MenuItem
                {
                    Id = Guid.Parse("a1111111-1111-1111-1111-111111111111"),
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
                    Id = Guid.Parse("a2222222-2222-2222-2222-222222222222"),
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
                    Id = Guid.Parse("a3333333-3333-3333-3333-333333333333"),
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

            var kitchen2 = new KitchenProfile
            {
                Id = Guid.Parse("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"),
                UserId = kitchenOwner2.Id,
                Slug = "anadolu-ev-lezzetleri",
                BusinessNameJson = "{\"ar\":\"مطبخ الأناضول للحلويات والمخبوزات\",\"en\":\"Anadolu Artisan Bakery & Sweets\",\"tr\":\"Anadolu Ev Lezzetleri & Fırın\"}",
                DescriptionJson = "{\"ar\":\"أشهى المخبوزات التركية والبقلاوة والمانتي اليدوي طازجة من الفرن مباشرة إلى منزلك.\",\"en\":\"Fresh handmade Turkish manti, borek, and artisan baklava baked daily.\",\"tr\":\"Günlük el açması mantı, su böreği ve ev yapımı baklava.\"}",
                CuisineType = "Bakery & Sweets",
                LogoUrl = "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=300&auto=format&fit=crop&q=80",
                BannerUrl = "https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=1200&auto=format&fit=crop&q=80",
                GalleryMediaJson = "[\"https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600\"]",
                ContactPhone = "+905360003344",
                WhatsAppNumber = "+905360003344",
                IbanBankName = "Garanti BBVA",
                IbanNumber = "TR88 0006 2000 1234 5678 9012",
                IbanAccountHolder = "Ayşe Yılmaz",
                City = "İstanbul",
                District = "Kadıköy",
                AddressDetails = "Moda Cad. No: 42, Kadıköy",
                AllowsPickup = true,
                ProvidesOwnDelivery = true,
                DeliveryRadiusKm = 10,
                MinimumOrder = 180,
                DeliveryFee = 30,
                EstimatedPrepTimeMinutes = 35,
                DepositPercentage = 40,
                ThemeConfigJson = "{\"primaryColor\":\"#A45B3D\",\"accentColor\":\"#D9BF77\"}",
                Rating = 4.8,
                ReviewCount = 1,
                IsVerified = true,
                ApprovalStatus = KitchenApprovalStatus.Approved,
                IsAvailable = true,
                IsActive = true,
                MenuItems = new List<MenuItem>
                {
                    new MenuItem
                    {
                        Id = Guid.Parse("b1111111-1111-1111-1111-111111111111"),
                        KitchenId = Guid.Parse("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb"),
                        CategoryId = "main",
                        NameJson = "{\"ar\":\"مانتي تركي يدوي بالزبادي والزبدة\",\"en\":\"Handmade Kayseri Manti\",\"tr\":\"El Açması Kayseri Mantısı\"}",
                        DescriptionJson = "{\"ar\":\"عجينة محشوة باللحم الطازج مع صلصة الزبادي بالثوم والزبدة بالسماق.\",\"en\":\"Hand-folded dumplings topped with garlic yogurt and spiced butter.\",\"tr\":\"Sarımsaklı yoğurt ve tereyağlı özel sos ile el açması mantı.\"}",
                        Price = 220,
                        DiscountPrice = 195,
                        ImageUrl = "https://images.unsplash.com/photo-1625944525533-473f1a3d54e7?w=600&auto=format&fit=crop&q=80",
                        IsAvailable = true,
                        DietaryTagsJson = "[\"halal\",\"homemade\"]"
                    }
                }
            };

            var pendingKitchen = new KitchenProfile
            {
                Id = Guid.Parse("cccccccc-cccc-cccc-cccc-cccccccccccc"),
                UserId = pendingKitchenOwner.Id,
                Slug = "aleppo-elite-kitchen",
                BusinessNameJson = "{\"ar\":\"مطبخ النخبة الحلبي (بانتظار موافقة الإدارة)\",\"en\":\"Aleppo Elite Kitchen (Pending Approval)\",\"tr\":\"Halep Elit Mutfağı (Onay Bekliyor)\"}",
                DescriptionJson = "{\"ar\":\"مشاوي وكبب حلبية أصيلة بانتظار التفعيل من مدير المنصة.\",\"en\":\"Authentic Aleppine grills and kebabs awaiting admin verification.\",\"tr\":\"Yönetici onayı bekleyen otantik Halep mutfağı.\"}",
                CuisineType = "Homemade Levantine",
                LogoUrl = "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=300&auto=format&fit=crop&q=80",
                BannerUrl = "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200&auto=format&fit=crop&q=80",
                ContactPhone = "+905370005566",
                WhatsAppNumber = "+905370005566",
                City = "İstanbul",
                District = "Fatih",
                AddressDetails = "Fevzipaşa Cad. No: 19, Fatih",
                DepositPercentage = 30,
                IsVerified = false,
                ApprovalStatus = KitchenApprovalStatus.Pending,
                IsAvailable = true,
                IsActive = true
            };

            context.Kitchens.AddRange(kitchen1, kitchen2, pendingKitchen);

            context.Reviews.AddRange(
                new Review
                {
                    KitchenId = kitchen1.Id,
                    CustomerId = customerUser.Id,
                    CustomerName = customerUser.FullName,
                    Rating = 5,
                    Comment = "المنسف رائع جداً وطازج وكأنه مطبوخ في البيت، والتوصيل في الموعد تماماً!",
                    CreatedAt = DateTime.UtcNow.AddDays(-3)
                },
                new Review
                {
                    KitchenId = kitchen2.Id,
                    CustomerId = customerUser.Id,
                    CustomerName = customerUser.FullName,
                    Rating = 5,
                    Comment = "El açması mantı harikaydı, sıcacık geldi.",
                    CreatedAt = DateTime.UtcNow.AddDays(-1)
                }
            );

            context.SaveChanges();
        }
    }
}
