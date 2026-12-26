import React from 'react'
import { useTranslation } from 'react-i18next'
import { 
  ArrowLeft, 
  Star, 
  Clock, 
  MapPin, 
  Phone, 
  MessageCircle, 
  CreditCard, 
  ShieldCheck, 
  Plus, 
  Calendar,
  Sparkles,
  CheckCircle,
  Copy
} from 'lucide-react'
import type { KitchenProfile, MenuItem, Review, SupportedLanguage } from '../types'

interface KitchenPortfolioViewProps {
  kitchen: KitchenProfile
  otherOpenKitchens?: KitchenProfile[]
  menuItems: MenuItem[]
  reviews: Review[]
  onBackToMarketplace: () => void
  onSelectKitchen?: (kitchenId: string) => void
  onAddToCart: (item: MenuItem, kitchen: KitchenProfile) => void
}

export const KitchenPortfolioView: React.FC<KitchenPortfolioViewProps> = ({
  kitchen,
  otherOpenKitchens = [],
  menuItems,
  reviews,
  onBackToMarketplace,
  onSelectKitchen,
  onAddToCart,
}) => {
  const { t, i18n } = useTranslation()
  const currentLang = (i18n.language || 'ar') as SupportedLanguage
  const [copiedIban, setCopiedIban] = React.useState(false)

  const kitchenItems = menuItems.filter((item) => item.kitchenId === kitchen.id)
  const kitchenReviews = reviews.filter((r) => r.kitchenId === kitchen.id)

  const copyIban = () => {
    navigator.clipboard.writeText(kitchen.ibanInfo.iban)
    setCopiedIban(true)
    setTimeout(() => setCopiedIban(false), 2000)
  }

  const openWhatsApp = () => {
    const text = encodeURIComponent(`مرحباً ${kitchen.businessName[currentLang]}، أود الاستفسار عن القائمة والطلبات المسبقة المتاحة لديكم.`)
    window.open(`https://wa.me/${kitchen.whatsappNumber.replace(/[^0-9]/g, '')}?text=${text}`, '_blank')
  }

  return (
    <div className="space-y-10 pb-24">
      
      {/* Back navigation */}
      <button
        onClick={onBackToMarketplace}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition shadow-sm"
      >
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
        <span>{t('nav.explore')}</span>
      </button>

      {/* Closed Kitchen Alert + Recommended Open Kitchens */}
      {!kitchen.isAvailable && (
        <div className="p-5 rounded-3xl bg-amber-50 dark:bg-amber-950/40 border-2 border-amber-300 dark:border-amber-800 space-y-3 shadow-sm">
          <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
            <Clock className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
            <div>
              <h3 className="font-black text-sm">تنبيه: هذا المطبخ مغلق أو غير متاح حالياً</h3>
              <p className="text-xs opacity-90 mt-0.5">
                لا يمكنك إضافة أصناف من هذا المطبخ الآن. يمكنك الطلب فوراً من المطابخ المفتوحة التالية:
              </p>
            </div>
          </div>

          {otherOpenKitchens.length > 0 && onSelectKitchen && (
            <div className="flex flex-wrap gap-2 pt-1">
              {otherOpenKitchens.slice(0, 3).map((alt) => (
                <button
                  key={alt.id}
                  onClick={() => onSelectKitchen(alt.id)}
                  className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-[#220E0F] border border-[#D9BF77]/60 text-xs font-bold text-[#6A2C2E] dark:text-[#D9BF77] hover:bg-[#6A2C2E] hover:text-[#F0E5D8] transition shadow-sm"
                >
                  <img src={alt.logoUrl} alt="" className="w-5 h-5 rounded-full object-cover" />
                  <span>{alt.businessName[currentLang]}</span>
                  <span className="text-[10px] text-emerald-600 font-black">• مفتوح الآن</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Hero Header with Kitchen's Custom Visual Identity */}
      <section 
        className="relative rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 dark:border-slate-800"
        style={{
          borderTopColor: kitchen.themeConfig.primaryColor,
          borderTopWidth: 6,
        }}
      >
        <div className="relative h-64 sm:h-80 w-full overflow-hidden bg-slate-900">
          <img
            src={kitchen.bannerUrl}
            alt="Hero banner"
            className="w-full h-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
          
          {/* Direct WhatsApp Pill */}
          <div className="absolute top-4 end-4">
            <button
              onClick={openWhatsApp}
              className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-lg shadow-emerald-900/30 transition backdrop-blur-md active:scale-95"
            >
              <MessageCircle className="w-4 h-4 fill-white" />
              <span>{t('portfolio.whatsappOrder')}</span>
            </button>
          </div>
        </div>

        {/* Floating Identity Card */}
        <div className="relative -mt-16 mx-4 sm:mx-8 p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 shadow-xl border border-slate-200/90 dark:border-slate-800 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
          <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-4 border-white dark:border-slate-900 shadow-xl overflow-hidden bg-slate-100 shrink-0">
              <img
                src={kitchen.logoUrl}
                alt="logo"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  {kitchen.businessName[currentLang]}
                </h1>
                {!kitchen.isAvailable && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300 text-xs font-bold border border-red-300/60">
                    غير متاح حالياً لاستقبال الطلبات
                  </span>
                )}
                {kitchen.isVerified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-xs font-bold border border-emerald-300/50">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {t('portfolio.verifiedKitchen')}
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
                {kitchen.description[currentLang]}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500 pt-1">
                <div className="flex items-center gap-1 font-bold text-slate-800 dark:text-slate-200">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span>{kitchen.rating}</span>
                  <span className="text-slate-400 font-normal">({kitchen.reviewCount} {t('kitchenCard.reviews')})</span>
                </div>
                <div className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" />
                  <span>{kitchen.addressDetails}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  <span>{kitchen.deliverySettings.estimatedPrepTimeMinutes} {t('kitchenCard.prepTime')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Contact & Info Actions */}
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <a
              href={`tel:${kitchen.contactPhone}`}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-100 transition"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>{t('portfolio.directCall')}</span>
            </a>

            <button
              onClick={openWhatsApp}
              className="flex-1 md:flex-initial flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Content Layout: Menu List + Sidebar (IBAN, Hours, Showcase) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Menu Items List */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>{t('menu.categories')}</span>
            </h2>
            <span className="text-xs font-bold text-slate-500">
              {kitchenItems.length} {t('menu.inStock')}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {kitchenItems.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="relative h-44 rounded-2xl overflow-hidden bg-slate-100">
                    <img
                      src={item.imageUrl}
                      alt={item.name[currentLang]}
                      className="w-full h-full object-cover"
                    />
                    {item.discountPrice && (
                      <span className="absolute top-2 start-2 px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10px] font-black shadow">
                        SALE
                      </span>
                    )}
                    {item.preparationLeadTimeHours && (
                      <span className="absolute bottom-2 start-2 px-2 py-1 rounded-lg bg-black/75 backdrop-blur-md text-amber-300 text-[10px] font-bold inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {t('menu.leadTime')} {item.preparationLeadTimeHours} {t('menu.hours')}
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">
                      {item.name[currentLang]}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                      {item.description[currentLang]}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {item.dietaryTags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 uppercase"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-between border-t border-slate-100 dark:border-slate-800 mt-4">
                  <div>
                    {item.discountPrice ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-lg font-extrabold text-rose-600">
                          {item.discountPrice} ₺
                        </span>
                        <span className="text-xs text-slate-400 line-through">
                          {item.price} ₺
                        </span>
                      </div>
                    ) : (
                      <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                        {item.price} ₺
                      </span>
                    )}
                  </div>

                  <button
                    disabled={!kitchen.isAvailable || !item.isAvailable}
                    onClick={() => kitchen.isAvailable && item.isAvailable && onAddToCart(item, kitchen)}
                    className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold shadow-md transition ${
                      kitchen.isAvailable && item.isAvailable
                        ? 'bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] active:scale-95'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    <span>{!kitchen.isAvailable ? 'المطبخ مغلق حالياً' : t('menu.addToCart')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Customer Reviews Section */}
          <div className="pt-10 space-y-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>{t('kitchenCard.reviews')} ({kitchenReviews.length})</span>
            </h3>

            <div className="space-y-4">
              {kitchenReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                      {rev.customerName}
                    </span>
                    <div className="flex items-center gap-1 text-amber-400 text-xs">
                      {[...Array(rev.rating)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    "{rev.comment}"
                  </p>
                  {rev.kitchenReply && (
                    <div className="ps-3 border-s-2 border-emerald-500 py-1 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-e-lg text-[11px] text-emerald-800 dark:text-emerald-300">
                      <span className="font-bold">{kitchen.businessName[currentLang]}: </span>
                      {rev.kitchenReply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Kitchen Sidebar Details (IBAN, Hours, Showcase Media) */}
        <div className="space-y-6">
          
          {/* Bank IBAN Card for Direct Wire Transfer */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold">
                <CreditCard className="w-4 h-4" />
                <span>{t('kitchenDashboard.financials')}</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 uppercase tracking-widest font-semibold">
                Official
              </span>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-slate-400 font-medium">
                {kitchen.ibanInfo.bankName} - {kitchen.ibanInfo.accountHolder}
              </span>
              <div className="p-3 rounded-xl bg-white/10 font-mono text-xs font-bold tracking-wider flex items-center justify-between">
                <span>{kitchen.ibanInfo.iban}</span>
                <button
                  onClick={copyIban}
                  className="p-1 rounded-md hover:bg-white/20 transition text-amber-300"
                  title="Copy IBAN"
                >
                  {copiedIban ? <CheckCircle className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <p className="text-[11px] text-slate-300 leading-normal">
              {t('checkout.ibanDesc')}
            </p>
          </div>

          {/* Working Hours */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              <span>{t('portfolio.workingHours')}</span>
            </h3>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {Object.entries(kitchen.workingHours).map(([day, val]) => (
                <div key={day} className="py-2 flex items-center justify-between">
                  <span className="capitalize font-medium text-slate-600 dark:text-slate-400">{day}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {val.isOpen ? `${val.openTime} - ${val.closeTime}` : t('kitchenCard.closed')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Visual Showcase Gallery */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              {t('portfolio.galleryAndVideos')}
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              {kitchen.galleryMedia.map((url, idx) => (
                <div key={idx} className="h-28 rounded-2xl overflow-hidden bg-slate-100">
                  <img
                    src={url}
                    alt="gallery item"
                    className="w-full h-full object-cover hover:scale-105 transition"
                  />
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  )
}
