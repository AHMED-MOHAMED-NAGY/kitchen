import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import './i18n'
import { Navbar } from './components/Navbar'
import { MarketplaceView } from './components/MarketplaceView'
import { KitchenPortfolioView } from './components/KitchenPortfolioView'
import { KitchenDashboardView } from './components/KitchenDashboardView'
import { AdminPanelView } from './components/AdminPanelView'
import { CartAndCheckoutDrawer } from './components/CartAndCheckoutDrawer'
import { AuthModal } from './components/AuthModal'
import { JwtViewerModal } from './components/JwtViewerModal'
import { 
  INITIAL_KITCHENS, 
  INITIAL_MENU_ITEMS, 
  INITIAL_ORDERS, 
  INITIAL_REVIEWS 
} from './data/mockData'
import type { 
  KitchenProfile, 
  MenuItem, 
  CartItem, 
  MasterOrder, 
  OrderStatus,
  User,
  SupportedLanguage 
} from './types'

export function App() {
  const { i18n } = useTranslation()
  const [currentView, setCurrentView] = useState<'marketplace' | 'portfolio' | 'kitchen' | 'admin'>('marketplace')
  
  // Theme state: dark vs light
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('theme') as 'light' | 'dark') || 'dark'
  })

  // Apply theme class to document
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  // URL language synchronization (/ar, /en, /tr) respecting Vite base path
  useEffect(() => {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '')
    const syncFromUrl = () => {
      const pathWithoutBase = base && window.location.pathname.startsWith(base)
        ? window.location.pathname.slice(base.length) || '/'
        : window.location.pathname
      const match = pathWithoutBase.match(/^\/(ar|en|tr)/)
      if (match) {
        const lang = match[1] as SupportedLanguage
        if (i18n.language !== lang) {
          i18n.changeLanguage(lang)
        }
      } else {
        // Initialize URL prefix if missing
        const currentLang = i18n.language || 'ar'
        window.history.replaceState(null, '', `${base}/${currentLang}${pathWithoutBase === '/' ? '' : pathWithoutBase}`)
      }
    }

    syncFromUrl()
    window.addEventListener('popstate', syncFromUrl)
    return () => window.removeEventListener('popstate', syncFromUrl)
  }, [i18n])

  // Auth & RBAC State
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('auth_user')
    if (saved) {
      try {
        return JSON.parse(saved)
      } catch {
        return null
      }
    }
    return null
  })
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [isJwtModalOpen, setIsJwtModalOpen] = useState(false)

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user)
    localStorage.setItem('auth_user', JSON.stringify(user))
  }

  const handleLogout = () => {
    setCurrentUser(null)
    localStorage.removeItem('auth_user')
  }

  // Data State
  const [kitchens, setKitchens] = useState<KitchenProfile[]>(INITIAL_KITCHENS)
  const [menuItems, setMenuItems] = useState<MenuItem[]>(INITIAL_MENU_ITEMS)
  const [orders, setOrders] = useState<MasterOrder[]>(INITIAL_ORDERS)
  const [reviews] = useState(INITIAL_REVIEWS)
  
  // Selected kitchen for Portfolio or Studio view
  const [selectedKitchenId, setSelectedKitchenId] = useState<string>(INITIAL_KITCHENS[0].id)
  
  // Cart state
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [isCartOpen, setIsCartOpen] = useState(false)

  const selectedKitchen = kitchens.find((k) => k.id === selectedKitchenId) || kitchens[0]

  // Add Item to Cart
  const handleAddToCart = (item: MenuItem, kitchen: KitchenProfile) => {
    setCartItems((prev) => {
      const existing = prev.find((ci) => ci.menuItem.id === item.id)
      if (existing) {
        return prev.map((ci) =>
          ci.menuItem.id === item.id ? { ...ci, quantity: ci.quantity + 1 } : ci
        )
      }
      const newItem: CartItem = {
        id: `ci-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        menuItem: item,
        kitchenId: kitchen.id,
        kitchenName: kitchen.businessName.ar,
        quantity: 1,
      }
      return [...prev, newItem]
    })
    setIsCartOpen(true)
  }

  // Update Cart Quantity
  const handleUpdateCartQuantity = (itemId: string, change: number) => {
    setCartItems((prev) => {
      return prev
        .map((ci) => {
          if (ci.id === itemId) {
            const nextQty = ci.quantity + change
            return nextQty > 0 ? { ...ci, quantity: nextQty } : null
          }
          return ci
        })
        .filter(Boolean) as CartItem[]
    })
  }

  // Remove Item from Cart
  const handleRemoveCartItem = (itemId: string) => {
    setCartItems((prev) => prev.filter((ci) => ci.id !== itemId))
  }

  // Handle Order Placement
  const handleOrderPlaced = (newOrder: MasterOrder) => {
    setOrders((prev) => [newOrder, ...prev])
    setCartItems([]) // Empty cart
  }

  // Kitchen Studio: Update Kitchen Theme/Details
  const handleUpdateKitchen = (updated: KitchenProfile) => {
    setKitchens((prev) => prev.map((k) => (k.id === updated.id ? updated : k)))
  }

  // Kitchen Studio: Update Order Status
  const handleUpdateOrderStatus = (masterOrderId: string, subOrderId: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((master) => {
        if (master.id === masterOrderId) {
          const updatedSubs = master.subOrders.map((sub) =>
            sub.id === subOrderId ? { ...sub, status: newStatus } : sub
          )
          return { ...master, subOrders: updatedSubs }
        }
        return master
      })
    )
  }

  // Kitchen Studio: Toggle Menu Item Availability
  const handleToggleItemAvailability = (itemId: string) => {
    setMenuItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, isAvailable: !item.isAvailable } : item
      )
    )
  }

  // Kitchen Studio: Add New Item
  const handleAddMenuItem = (newItem: MenuItem) => {
    setMenuItems((prev) => [newItem, ...prev])
  }

  // Kitchen Studio: Apply / Remove Item Discount
  const handleApplyItemDiscount = (itemId: string, discountPrice: number | null) => {
    setMenuItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          return {
            ...item,
            discountPrice: discountPrice === null ? undefined : discountPrice,
          }
        }
        return item
      })
    )
  }

  // Admin: Toggle Verification
  const handleToggleKitchenVerification = (kitchenId: string) => {
    setKitchens((prev) =>
      prev.map((k) => (k.id === kitchenId ? { ...k, isVerified: !k.isVerified } : k))
    )
  }

  // Admin: Toggle Active
  const handleToggleKitchenActive = (kitchenId: string) => {
    setKitchens((prev) =>
      prev.map((k) => (k.id === kitchenId ? { ...k, isActive: !k.isActive } : k))
    )
  }

  const cartTotal = cartItems.reduce(
    (sum, ci) => sum + (ci.menuItem.discountPrice || ci.menuItem.price) * ci.quantity,
    0
  )
  const cartItemCount = cartItems.reduce((sum, ci) => sum + ci.quantity, 0)

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between selection:bg-rose-500 selection:text-white transition-colors duration-200">
      
      {/* Top Navigation */}
      <Navbar
        currentView={currentView}
        setCurrentView={setCurrentView}
        cartItemCount={cartItemCount}
        cartTotal={cartTotal}
        onOpenCart={() => setIsCartOpen(true)}
        currentUser={currentUser}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenJwtModal={() => setIsJwtModalOpen(true)}
      />

      {/* Main Body (Extra bottom padding on mobile for App Bar) */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-20 lg:pb-8">
        {currentView === 'marketplace' && (
          <MarketplaceView
            kitchens={kitchens.filter((k) => k.isActive)}
            menuItems={menuItems}
            onSelectKitchen={(kId) => {
              setSelectedKitchenId(kId)
              setCurrentView('portfolio')
            }}
            onAddToCart={handleAddToCart}
          />
        )}

        {currentView === 'portfolio' && (
          <KitchenPortfolioView
            kitchen={selectedKitchen}
            menuItems={menuItems}
            reviews={reviews}
            onBackToMarketplace={() => setCurrentView('marketplace')}
            onAddToCart={handleAddToCart}
          />
        )}

        {currentView === 'kitchen' && (
          <KitchenDashboardView
            kitchen={selectedKitchen}
            orders={orders}
            menuItems={menuItems}
            currentUser={currentUser}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onUpdateKitchen={handleUpdateKitchen}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onToggleItemAvailability={handleToggleItemAvailability}
            onAddMenuItem={handleAddMenuItem}
            onApplyItemDiscount={handleApplyItemDiscount}
          />
        )}

        {currentView === 'admin' && (
          <AdminPanelView
            kitchens={kitchens}
            orders={orders}
            currentUser={currentUser}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onToggleKitchenVerification={handleToggleKitchenVerification}
            onToggleKitchenActive={handleToggleKitchenActive}
          />
        )}
      </main>

      {/* Unified Cart & Checkout Drawer */}
      <CartAndCheckoutDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        kitchens={kitchens}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onOrderPlaced={handleOrderPlaced}
      />

      {/* Authentication Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* JWT Security & Token Inspector Modal */}
      <JwtViewerModal
        isOpen={isJwtModalOpen}
        onClose={() => setIsJwtModalOpen(false)}
      />

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-6 sm:py-8 text-center text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 mt-12 mb-14 lg:mb-0">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p className="font-bold text-slate-700 dark:text-slate-300">
            مطبخ | Matbakh Cloud Kitchen & Artisan Aggregator Platform
          </p>
          <p>
            Connected to PostgreSQL (localhost:5432) • .NET 9 Web API • SignalR Audio Dispatch • React 19
          </p>
        </div>
      </footer>

    </div>
  )
}

export default App
