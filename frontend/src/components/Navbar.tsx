import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ShoppingBag,
  Globe,
  Store,
  ChefHat,
  ShieldCheck,
  UtensilsCrossed,
  ChevronDown,
  Lock,
  LogOut,
  User as UserIcon,
  Sun,
  Moon,
  Package,
} from 'lucide-react'
import type { SupportedLanguage, User } from '../types'

export type AppView = 'marketplace' | 'portfolio' | 'kitchen' | 'admin' | 'my_orders' | 'order_details' | 'profile'

interface NavbarProps {
  currentView: AppView
  onViewChange: (view: AppView) => void
  cartCount: number
  onOpenCart: () => void
  pendingOrdersCount: number
  currentUser: User | null
  onOpenAuthModal: () => void
  onLogout: () => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onViewChange,
  cartCount,
  onOpenCart,
  pendingOrdersCount,
  currentUser,
  onOpenAuthModal,
  onLogout,
  theme,
  onToggleTheme,
}) => {
  const { t, i18n } = useTranslation()
  const currentLang = (i18n.language || 'ar') as SupportedLanguage
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  const handleLanguageChange = (lang: SupportedLanguage) => {
    i18n.changeLanguage(lang)
    setLangMenuOpen(false)
    const base = import.meta.env.BASE_URL.replace(/\/$/, '')
    const pathWithoutBase = base && window.location.pathname.startsWith(base)
      ? window.location.pathname.slice(base.length)
      : window.location.pathname
    const currentPath = pathWithoutBase.replace(/^\/(ar|en|tr)/, '')
    const newPath = `${base}/${lang}${currentPath || ''}`
    window.history.pushState(null, '', newPath)
  }

  const languages: { code: SupportedLanguage; label: string; flag: string }[] = [
    { code: 'ar', label: 'العربية (RTL)', flag: '🇸🇦' },
    { code: 'en', label: 'English (EN)', flag: '🇬🇧' },
    { code: 'tr', label: 'Türkçe (TR)', flag: '🇹🇷' },
  ]

  // Strict RBAC: Admin cannot access private Kitchen operational pages
  const isKitchenOnly = currentUser?.role === 'kitchen'
  const isAdmin = currentUser?.role === 'admin'
  const isCustomer = currentUser?.role === 'customer'

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-[#D9BF77]/40 dark:border-[#A45B3D]/30 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
        {/* Brand Logo */}
        <button
          onClick={() => onViewChange('marketplace')}
          className="flex items-center gap-2.5 group focus:outline-none"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-br from-[#6A2C2E] to-[#A45B3D] flex items-center justify-center shadow-lg shadow-[#6A2C2E]/25 group-hover:scale-105 transition-transform">
            <UtensilsCrossed className="w-5 h-5 sm:w-6 sm:h-6 text-[#F0E5D8]" />
          </div>
          <div className="flex flex-col text-start">
            <span className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#6A2C2E] dark:text-[#D9BF77]">
              {t('app.title')}
            </span>
            <span className="text-[10px] sm:text-xs text-[#6A2C2E]/75 dark:text-[#F0E5D8]/70 font-medium hidden sm:block leading-none mt-0.5">
              {t('app.tagline')}
            </span>
          </div>
        </button>

        {/* Center Navigation (Role-aware) */}
        <nav className="hidden md:flex items-center bg-[#F0E5D8] dark:bg-[#2A1112] p-1 rounded-2xl border border-[#D9BF77]/50 dark:border-[#A45B3D]/30">
          <button
            onClick={() => onViewChange('marketplace')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-all ${
              currentView === 'marketplace' || currentView === 'portfolio'
                ? 'bg-[#6A2C2E] text-[#F0E5D8] shadow-sm'
                : 'text-[#2B1414] dark:text-[#F0E5D8]/80 hover:text-[#6A2C2E] dark:hover:text-[#D9BF77]'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>{t('nav.marketplace')}</span>
          </button>

          {isCustomer && (
            <button
              onClick={() => onViewChange('my_orders')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-all ${
                currentView === 'my_orders' || currentView === 'order_details'
                  ? 'bg-[#6A2C2E] text-[#F0E5D8] shadow-sm'
                  : 'text-[#2B1414] dark:text-[#F0E5D8]/80 hover:text-[#6A2C2E] dark:hover:text-[#D9BF77]'
              }`}
            >
              <Package className="w-4 h-4" />
              <span>طلباتي</span>
            </button>
          )}

          {currentUser && (
            <button
              onClick={() => onViewChange('profile')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-all ${
                currentView === 'profile'
                  ? 'bg-[#6A2C2E] text-[#F0E5D8] shadow-sm'
                  : 'text-[#2B1414] dark:text-[#F0E5D8]/80 hover:text-[#6A2C2E] dark:hover:text-[#D9BF77]'
              }`}
            >
              <UserIcon className="w-4 h-4" />
              <span>ملفي</span>
            </button>
          )}

          {isKitchenOnly && (
            <button
              onClick={() => onViewChange('kitchen')}
              className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-all ${
                currentView === 'kitchen'
                  ? 'bg-[#6A2C2E] text-[#F0E5D8] shadow-sm'
                  : 'text-[#2B1414] dark:text-[#F0E5D8]/80 hover:text-[#6A2C2E] dark:hover:text-[#D9BF77]'
              }`}
            >
              <ChefHat className="w-4 h-4" />
              <span>{t('nav.kitchen_dashboard')}</span>
              {pendingOrdersCount > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#A45B3D] text-[10px] font-bold text-white">
                  {pendingOrdersCount}
                </span>
              )}
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => onViewChange('admin')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-bold transition-all ${
                currentView === 'admin'
                  ? 'bg-[#6A2C2E] text-[#F0E5D8] shadow-sm'
                  : 'text-[#2B1414] dark:text-[#F0E5D8]/80 hover:text-[#6A2C2E] dark:hover:text-[#D9BF77]'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{t('nav.admin_panel')}</span>
            </button>
          )}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Theme Switcher (Light/Dark fixed) */}
          <button
            onClick={onToggleTheme}
            className="p-2 sm:p-2.5 rounded-xl bg-[#F0E5D8] dark:bg-[#2A1112] hover:bg-[#D9BF77]/40 dark:hover:bg-[#3A0B0B] text-[#6A2C2E] dark:text-[#D9BF77] border border-[#D9BF77]/60 dark:border-[#A45B3D]/40 transition-colors"
            title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Language Switcher */}
          <div className="relative">
            <button
              onClick={() => setLangMenuOpen(!langMenuOpen)}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-[#F0E5D8] dark:bg-[#2A1112] hover:bg-[#D9BF77]/40 dark:hover:bg-[#3A0B0B] text-xs sm:text-sm font-bold text-[#2B1414] dark:text-[#F0E5D8] border border-[#D9BF77]/60 dark:border-[#A45B3D]/40 transition-colors"
            >
              <Globe className="w-4 h-4 text-[#6A2C2E] dark:text-[#D9BF77]" />
              <span className="uppercase">{currentLang}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-70" />
            </button>

            {langMenuOpen && (
              <div className="absolute end-0 mt-2 w-44 rounded-2xl bg-white dark:bg-[#220E0F] shadow-xl border border-[#D9BF77]/50 dark:border-[#A45B3D]/40 py-1.5 z-50">
                {languages.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => handleLanguageChange(l.code)}
                    className={`w-full flex items-center gap-2.5 px-4 py-2 text-sm transition-colors ${
                      currentLang === l.code
                        ? 'bg-[#F0E5D8] dark:bg-[#3A0B0B] text-[#6A2C2E] dark:text-[#D9BF77] font-bold'
                        : 'text-[#2B1414] dark:text-[#F0E5D8] hover:bg-[#FBF7F2] dark:hover:bg-[#2A1112]'
                    }`}
                  >
                    <span>{l.flag}</span>
                    <span>{l.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Auth / User Account */}
          {currentUser ? (
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F0E5D8] dark:bg-[#2A1112] border border-[#D9BF77]/60 dark:border-[#A45B3D]/40 text-xs sm:text-sm font-bold text-[#2B1414] dark:text-[#F0E5D8]"
              >
                <UserIcon className="w-4 h-4 text-[#6A2C2E] dark:text-[#D9BF77]" />
                <span className="hidden sm:inline max-w-[110px] truncate">{currentUser.name}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              {userMenuOpen && (
                <div className="absolute end-0 mt-2 w-52 rounded-2xl bg-white dark:bg-[#220E0F] shadow-xl border border-[#D9BF77]/50 dark:border-[#A45B3D]/40 p-2 z-50 space-y-1">
                  <div className="px-3 py-2 border-b border-[#D9BF77]/30">
                    <div className="text-xs font-extrabold text-[#2B1414] dark:text-[#F5EDE4] truncate">{currentUser.name}</div>
                    <div className="text-[10px] text-[#6A2C2E] dark:text-[#D9BF77] uppercase font-bold">{currentUser.role}</div>
                  </div>
                  <button
                    onClick={() => { onViewChange('my_orders'); setUserMenuOpen(false) }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] hover:bg-[#F0E5D8] dark:hover:bg-[#3A0B0B]"
                  >
                    <Package className="w-4 h-4 text-[#A45B3D]" />
                    <span>طلباتي وتتبع الطلبات</span>
                  </button>
                  <button
                    onClick={() => { onViewChange('profile'); setUserMenuOpen(false) }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-[#2B1414] dark:text-[#F0E5D8] hover:bg-[#F0E5D8] dark:hover:bg-[#3A0B0B]"
                  >
                    <UserIcon className="w-4 h-4 text-[#A45B3D]" />
                    <span>ملفي الشخصي</span>
                  </button>
                  <button
                    onClick={() => { onLogout(); setUserMenuOpen(false) }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>تسجيل الخروج</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={onOpenAuthModal}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F0E5D8] hover:bg-[#D9BF77]/50 dark:bg-[#2A1112] dark:hover:bg-[#3A0B0B] text-[#6A2C2E] dark:text-[#D9BF77] border border-[#6A2C2E]/30 dark:border-[#D9BF77]/40 text-xs sm:text-sm font-extrabold transition"
            >
              <Lock className="w-4 h-4" />
              <span>دخول</span>
            </button>
          )}

          {/* Cart Button */}
          <button
            onClick={onOpenCart}
            className="relative flex items-center gap-2 px-3.5 py-2 sm:py-2.5 rounded-xl bg-[#6A2C2E] hover:bg-[#3A0B0B] text-[#F0E5D8] font-bold text-xs sm:text-sm shadow-md transition-all"
          >
            <ShoppingBag className="w-4 h-4" />
            <span className="hidden sm:inline">{t('nav.cart')}</span>
            {cartCount > 0 && (
              <span className="px-1.5 py-0.5 text-[11px] font-black rounded-full bg-[#D9BF77] text-[#3A0B0B]">
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
