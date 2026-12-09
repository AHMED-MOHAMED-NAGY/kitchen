import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { 
  ShoppingBag, 
  UtensilsCrossed, 
  ChefHat, 
  ShieldCheck, 
  Globe, 
  Store,
  ChevronDown,
  Sparkles,
  Sun,
  Moon,
  User as UserIcon,
  LogOut,
  Lock,
  KeyRound
} from 'lucide-react'
import type { SupportedLanguage, User } from '../types'

interface NavbarProps {
  currentView: 'marketplace' | 'portfolio' | 'kitchen' | 'admin'
  setCurrentView: (view: 'marketplace' | 'portfolio' | 'kitchen' | 'admin') => void
  cartItemCount: number
  cartTotal: number
  onOpenCart: () => void
  currentUser: User | null
  onOpenAuthModal: () => void
  onLogout: () => void
  theme: 'light' | 'dark'
  onToggleTheme: () => void
  onOpenJwtModal: () => void
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  cartItemCount,
  cartTotal,
  onOpenCart,
  currentUser,
  onOpenAuthModal,
  onLogout,
  theme,
  onToggleTheme,
  onOpenJwtModal,
}) => {
  const { t, i18n } = useTranslation()
  const currentLang = (i18n.language || 'ar') as SupportedLanguage
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  const handleLanguageChange = (lang: SupportedLanguage) => {
    i18n.changeLanguage(lang)
    setLangMenuOpen(false)
    
    // Update URL prefix (/ar, /en, /tr) respecting Vite base path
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

  return (
    <>
      {/* Top Header */}
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200/80 dark:border-slate-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          
          {/* Brand Logo & Tagline */}
          <div 
            onClick={() => setCurrentView('marketplace')}
            className="flex items-center gap-2.5 cursor-pointer group select-none shrink-0"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-tr from-amber-600 via-rose-500 to-orange-400 p-0.5 shadow-md shadow-rose-500/20 group-hover:scale-105 transition-transform duration-300">
              <div className="w-full h-full bg-white dark:bg-slate-900 rounded-[14px] flex items-center justify-center">
                <UtensilsCrossed className="w-5 h-5 sm:w-6 sm:h-6 text-rose-500 group-hover:rotate-12 transition-transform duration-300" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl sm:text-2xl font-black tracking-tight bg-gradient-to-r from-amber-600 via-rose-600 to-orange-500 bg-clip-text text-transparent">
                  {t('brand.name')}
                </span>
                <span className="hidden xs:inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  <Sparkles className="w-2.5 h-2.5 text-amber-600 animate-pulse" />
                  Artisan
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden md:block">
                {t('brand.tagline')}
              </p>
            </div>
          </div>

          {/* Desktop Navigation Switcher (Hidden on Mobile screens to prevent overflow!) */}
          <nav className="hidden lg:flex items-center p-1 bg-slate-100/90 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm font-semibold shadow-inner">
            <button
              onClick={() => setCurrentView('marketplace')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg transition-all duration-200 ${
                currentView === 'marketplace' || currentView === 'portfolio'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Store className="w-4 h-4" />
              <span>{t('nav.explore')}</span>
            </button>

            <button
              onClick={() => setCurrentView('kitchen')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg transition-all duration-200 ${
                currentView === 'kitchen'
                  ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ChefHat className="w-4 h-4" />
              <span>{t('nav.kitchenPortal')}</span>
            </button>

            <button
              onClick={() => setCurrentView('admin')}
              className={`flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-lg transition-all duration-200 ${
                currentView === 'admin'
                  ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{t('nav.adminPanel')}</span>
            </button>
          </nav>

          {/* Right Controls: Theme Toggle + Language Selector + Auth + Cart */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* JWT Token Inspector & Fetcher */}
            <button
              onClick={onOpenJwtModal}
              className="p-2 sm:p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition shadow-sm flex items-center gap-1"
              title="فاحص ومولد رموز JWT (JWT Token & Security Inspector)"
            >
              <KeyRound className="w-4 h-4" />
              <span className="hidden xl:inline text-[10px] font-mono font-bold uppercase">JWT</span>
            </button>

            {/* Dark / Light Mode Switcher */}
            <button
              onClick={onToggleTheme}
              className="p-2 sm:p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition shadow-sm"
              title={theme === 'dark' ? 'التحويل للوضع النهاري (White Mode)' : 'التحويل للوضع الليلي (Dark Mode)'}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400 animate-spin-slow" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-600" />
              )}
            </button>

            {/* Language Selector Dropdown */}
            <div className="relative">
              <button
                onClick={() => setLangMenuOpen(!langMenuOpen)}
                className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 transition shadow-sm"
                title={t('nav.switchLanguage')}
              >
                <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500" />
                <span className="uppercase">{currentLang}</span>
                <ChevronDown className="w-3 h-3 text-slate-400" />
              </button>

              {langMenuOpen && (
                <div className="absolute end-0 mt-2 w-44 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-2 z-50">
                  {languages.map((item) => (
                    <button
                      key={item.code}
                      onClick={() => handleLanguageChange(item.code)}
                      className={`w-full text-start px-3.5 py-2 text-xs flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 transition ${
                        currentLang === item.code ? 'font-bold text-rose-600 dark:text-rose-400 bg-rose-50/50 dark:bg-rose-950/30' : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span>{item.flag}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* User Profile / Login Action (Desktop) */}
            <div className="relative hidden sm:block">
              {currentUser ? (
                <div>
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-amber-500 to-rose-500 text-white flex items-center justify-center text-[10px]">
                      {currentUser.name.charAt(0)}
                    </div>
                    <span className="max-w-[100px] truncate">{currentUser.name}</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-900 font-mono text-slate-500 uppercase">
                      {currentUser.role}
                    </span>
                  </button>

                  {userMenuOpen && (
                    <div className="absolute end-0 mt-2 w-48 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-2 z-50 space-y-1 text-xs">
                      <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                        <p className="font-bold text-slate-900 dark:text-white truncate">{currentUser.name}</p>
                        <p className="text-[11px] text-slate-400 truncate">{currentUser.email}</p>
                      </div>
                      <button
                        onClick={() => {
                          setUserMenuOpen(false)
                          onLogout()
                        }}
                        className="w-full text-start px-3 py-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl font-bold flex items-center gap-2 transition"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{t('nav.logout')}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <button
                  onClick={onOpenAuthModal}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold transition"
                >
                  <Lock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t('nav.login')}</span>
                </button>
              )}
            </div>

            {/* Cart Button with Live Badge */}
            <button
              onClick={onOpenCart}
              className="relative flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-rose-600/25 active:scale-95 transition-all"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden md:inline">{t('nav.cart')}</span>
              {cartItemCount > 0 && (
                <span className="flex items-center justify-center min-w-[18px] sm:min-w-[20px] h-4 sm:h-5 px-1 rounded-full bg-white text-rose-600 text-[10px] sm:text-[11px] font-black shadow-sm">
                  {cartItemCount}
                </span>
              )}
              {cartTotal > 0 && (
                <span className="hidden sm:inline ps-1 border-s border-rose-400 font-bold text-xs">
                  {cartTotal} ₺
                </span>
              )}
            </button>

          </div>

        </div>
      </header>

      {/* MOBILE BOTTOM NAVIGATION BAR (Fixed at bottom on phones for supreme UX!) */}
      <nav className="lg:hidden fixed bottom-0 start-0 end-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-2 py-1.5 flex items-center justify-around shadow-2xl">
        <button
          onClick={() => setCurrentView('marketplace')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition ${
            currentView === 'marketplace' || currentView === 'portfolio'
              ? 'text-rose-600 dark:text-rose-400 font-black'
              : 'text-slate-500 dark:text-slate-400 font-medium'
          }`}
        >
          <Store className="w-5 h-5" />
          <span className="text-[10px]">{t('nav.explore')}</span>
        </button>

        <button
          onClick={() => setCurrentView('kitchen')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition ${
            currentView === 'kitchen'
              ? 'text-emerald-600 dark:text-emerald-400 font-black'
              : 'text-slate-500 dark:text-slate-400 font-medium'
          }`}
        >
          <ChefHat className="w-5 h-5" />
          <span className="text-[10px]">{t('nav.kitchenPortal')}</span>
        </button>

        <button
          onClick={() => setCurrentView('admin')}
          className={`flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition ${
            currentView === 'admin'
              ? 'text-purple-600 dark:text-purple-400 font-black'
              : 'text-slate-500 dark:text-slate-400 font-medium'
          }`}
        >
          <ShieldCheck className="w-5 h-5" />
          <span className="text-[10px]">{t('nav.adminPanel')}</span>
        </button>

        <button
          onClick={currentUser ? onLogout : onOpenAuthModal}
          className="flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl text-slate-500 dark:text-slate-400 font-medium transition"
        >
          <UserIcon className="w-5 h-5" />
          <span className="text-[10px]">{currentUser ? 'خروج' : 'دخول'}</span>
        </button>
      </nav>
    </>
  )
}
