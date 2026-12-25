import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { 
  Search, 
  Star, 
  Clock, 
  MapPin, 
  Bike, 
  ShieldCheck, 
  CalendarDays, 
  Sparkles,
  ShoppingBag,
  ArrowRight,
  Flame,
  CheckCircle2
} from 'lucide-react'
import type { KitchenProfile, MenuItem, SupportedLanguage } from '../types'

interface MarketplaceViewProps {
  kitchens: KitchenProfile[]
  menuItems: MenuItem[]
  onSelectKitchen: (kitchenId: string) => void
  onAddToCart: (item: MenuItem, kitchen: KitchenProfile) => void
}

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  kitchens,
  menuItems,
  onSelectKitchen,
  onAddToCart,
}) => {
  const { t, i18n } = useTranslation()
  const currentLang = (i18n.language || 'ar') as SupportedLanguage
  
  const [searchQuery, setSearchQuery] = useState('')
  const [activeFilter, setActiveFilter] = useState<'all' | 'homemade' | 'baking' | 'healthy' | 'preorder'>('all')

  const filterTabs = [
    { id: 'all', label: t('hero.filterAll'), icon: Sparkles },
    { id: 'homemade', label: t('hero.filterHomemade'), icon: Flame },
    { id: 'baking', label: t('hero.filterBaking'), icon: Sparkles },
    { id: 'healthy', label: t('hero.filterHealthy'), icon: CheckCircle2 },
    { id: 'preorder', label: t('hero.filterPreorders'), icon: CalendarDays },
  ] as const

  // Filter kitchens based on query and category
  const filteredKitchens = kitchens.filter((k) => {
    const nameMatch = k.businessName[currentLang]?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      k.description[currentLang]?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                      k.cuisineType.toLowerCase().includes(searchQuery.toLowerCase())
    
    if (!nameMatch) return false

    if (activeFilter === 'homemade') return k.cuisineType.toLowerCase().includes('levantine') || k.cuisineType.toLowerCase().includes('home')
    if (activeFilter === 'baking') return k.cuisineType.toLowerCase().includes('sweets') || k.cuisineType.toLowerCase().includes('pastry')
    if (activeFilter === 'healthy') return k.cuisineType.toLowerCase().includes('healthy') || k.cuisineType.toLowerCase().includes('diet')
    if (activeFilter === 'preorder') return k.deliverySettings.allowsPickup || k.workingHours.friday.isOpen
    return true
  })

  return (
    <div className="space-y-12 pb-20">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#3A0B0B] via-[#6A2C2E] to-[#A45B3D] text-[#F0E5D8] p-8 sm:p-14 shadow-2xl shadow-[#3A0B0B]/30">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,191,119,0.22),transparent_60%)] pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[#F0E5D8] text-xs font-bold tracking-wide border border-[#D9BF77]/40">
            <Sparkles className="w-3.5 h-3.5 text-[#D9BF77]" />
            <span>{t('hero.badge')}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight sm:leading-none">
            {t('hero.title')}
          </h1>

          <p className="text-sm sm:text-lg text-[#F0E5D8]/90 font-medium leading-relaxed max-w-2xl">
            {t('hero.subtitle')}
          </p>

          {/* Search Bar */}
          <div className="pt-2">
            <div className="relative flex items-center max-w-xl">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value.replace(/[<>]/g, ''))}
                placeholder={t('hero.searchPlaceholder')}
                className="w-full py-4 ps-12 pe-4 rounded-2xl bg-[#FBF7F2] text-[#2B1414] placeholder-[#6A2C2E]/60 font-medium text-sm sm:text-base shadow-xl focus:outline-none focus:ring-4 focus:ring-[#D9BF77]/60 transition"
              />
              <Search className="w-5 h-5 text-[#6A2C2E] absolute start-4 pointer-events-none" />
            </div>
          </div>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-none">
        {filterTabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeFilter === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveFilter(tab.id as typeof activeFilter)}
              className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all duration-200 ${
                isActive
                  ? 'bg-[#6A2C2E] text-[#F0E5D8] shadow-lg shadow-[#6A2C2E]/30 scale-102'
                  : 'bg-white dark:bg-[#220E0F] border border-[#D9BF77]/50 dark:border-[#A45B3D]/40 text-[#2B1414] dark:text-[#F0E5D8] hover:border-[#6A2C2E] hover:bg-[#F0E5D8]/50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Kitchens Grid Section */}
      <section className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t('nav.explore')}
            </h2>
            <p className="text-sm text-slate-500">
              {filteredKitchens.length} {t('roles.kitchen')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredKitchens.map((kitchen) => (
            <div
              key={kitchen.id}
              className="group bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                {/* Kitchen Banner with Logo overlay */}
                <div className="relative h-48 overflow-hidden bg-slate-100">
                  <img
                    src={kitchen.bannerUrl}
                    alt={kitchen.businessName[currentLang]}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
                  
                  {/* Availability / Verified Badge */}
                  <div className="absolute top-3 end-3 flex flex-col items-end gap-1.5">
                    {!kitchen.isAvailable ? (
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-600/95 text-white text-[11px] font-bold shadow-md">
                        <span>غير متاح حالياً</span>
                      </div>
                    ) : kitchen.isVerified ? (
                      <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600/95 text-white text-[11px] font-bold shadow-md backdrop-blur-sm">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{t('portfolio.verifiedKitchen')}</span>
                      </div>
                    ) : null}
                  </div>

                  {/* Rating Tag */}
                  <div className="absolute bottom-3 start-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white text-xs font-extrabold shadow-md backdrop-blur-md">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{kitchen.rating}</span>
                    <span className="text-slate-400 font-normal">({kitchen.reviewCount})</span>
                  </div>

                  {/* Kitchen Logo */}
                  <div className="absolute -bottom-5 end-4 w-14 h-14 rounded-2xl border-2 border-white dark:border-slate-900 shadow-md overflow-hidden bg-white">
                    <img
                      src={kitchen.logoUrl}
                      alt="logo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                {/* Body Details */}
                <div className="p-6 pt-7 space-y-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-rose-600 transition-colors">
                      {kitchen.businessName[currentLang]}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-1">
                      {kitchen.description[currentLang]}
                    </p>
                  </div>

                  {/* Location & Prep Time */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400 font-medium">
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" />
                      <span>{kitchen.district}, {kitchen.city}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-500" />
                      <span>{kitchen.deliverySettings.estimatedPrepTimeMinutes} {t('kitchenCard.prepTime')}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Bike className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{kitchen.deliverySettings.deliveryFee > 0 ? `${kitchen.deliverySettings.deliveryFee} ₺` : t('kitchenCard.freeDelivery')}</span>
                    </div>
                  </div>

                  {/* Badges: Pickup / Preorder */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {kitchen.deliverySettings.allowsPickup && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {t('kitchenCard.pickupAvailable')}
                      </span>
                    )}
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/50 dark:border-amber-900/50">
                      {t('kitchenCard.preorderAvailable')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-6 pt-0">
                <button
                  onClick={() => onSelectKitchen(kitchen.id)}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-slate-900 hover:bg-rose-600 dark:bg-slate-800 dark:hover:bg-rose-600 text-white font-bold text-xs sm:text-sm shadow-md transition-all duration-200"
                >
                  <span>{t('kitchenCard.viewMenu')}</span>
                  <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Signature Dishes Carousel */}
      <section className="space-y-6 pt-8 border-t border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t('nav.popular')}
          </h2>
          <p className="text-sm text-slate-500">
            {t('hero.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {menuItems.slice(0, 4).map((item) => {
            const kitchen = kitchens.find((k) => k.id === item.kitchenId)
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm hover:shadow-lg transition flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-40 rounded-2xl overflow-hidden bg-slate-100 mb-3">
                    <img
                      src={item.imageUrl}
                      alt={item.name[currentLang]}
                      className="w-full h-full object-cover hover:scale-105 transition duration-300"
                    />
                    {item.discountPrice && (
                      <span className="absolute top-2 start-2 px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10px] font-black shadow">
                        SALE
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                      {kitchen?.businessName[currentLang]}
                    </span>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">
                      {item.name[currentLang]}
                    </h4>
                    <p className="text-xs text-slate-500 line-clamp-2">
                      {item.description[currentLang]}
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-between">
                  <div>
                    {item.discountPrice ? (
                      <div className="flex items-center gap-1.5">
                        <span className="text-base font-extrabold text-rose-600">
                          {item.discountPrice} ₺
                        </span>
                        <span className="text-xs text-slate-400 line-through">
                          {item.price} ₺
                        </span>
                      </div>
                    ) : (
                      <span className="text-base font-extrabold text-slate-900 dark:text-white">
                        {item.price} ₺
                      </span>
                    )}
                  </div>

                  <button
                    disabled={!kitchen || !kitchen.isAvailable}
                    onClick={() => kitchen && kitchen.isAvailable && onAddToCart(item, kitchen)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-md transition ${
                      kitchen && kitchen.isAvailable
                        ? 'bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] active:scale-95'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>{kitchen?.isAvailable ? t('menu.addToCart') : 'المطبخ غير متاح'}</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </section>

    </div>
  )
}
