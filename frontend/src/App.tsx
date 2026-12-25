import { useState, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import './i18n'
import { Navbar, type AppView } from './components/Navbar'
import { MarketplaceView } from './components/MarketplaceView'
import { KitchenPortfolioView } from './components/KitchenPortfolioView'
import { KitchenDashboardView } from './components/KitchenDashboardView'
import { AdminPanelView } from './components/AdminPanelView'
import { CartAndCheckoutDrawer } from './components/CartAndCheckoutDrawer'
import { AuthModal } from './components/AuthModal'
import { MyOrdersView } from './components/MyOrdersView'
import { MyProfileView } from './components/MyProfileView'
import {
  fetchKitchensFromDb,
  fetchAllKitchensForAdmin,
  fetchMyOrdersFromDb,
  fetchKitchenOrdersFromDb,
  fetchAllOrdersForAdmin,
  fetchReviewsFromDb,
  setKitchenAvailability,
  approveKitchenByAdmin,
  rejectKitchenByAdmin,
  approveOrderByKitchen,
  rejectOrderByKitchen,
  updateSubOrderStatusInDb,
  clearSession,
  getActiveToken,
  fetchMyProfile,
} from './services/api'
import type {
  KitchenProfile,
  MenuItem,
  CartItem,
  MasterOrder,
  OrderStatus,
  Review,
  User,
  SupportedLanguage,
} from './types'

export function App() {
  const { i18n } = useTranslation()
  const [currentView, setCurrentView] = useState<AppView>('marketplace')

  // Theme state: light vs dark (fixed with @custom-variant dark)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('theme') as 'light' | 'dark') || 'light'
  })

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))

  // URL language synchronization (/ar, /en, /tr) respecting Vite base path
  useEffect(() => {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '')
    const syncFromUrl = () => {
      const pathWithoutBase =
        base && window.location.pathname.startsWith(base)
          ? window.location.pathname.slice(base.length) || '/'
          : window.location.pathname
      const match = pathWithoutBase.match(/^\/(ar|en|tr)/)
      if (match) {
        const lang = match[1] as SupportedLanguage
        if (i18n.language !== lang) i18n.changeLanguage(lang)
      } else {
        const currentLang = i18n.language || 'ar'
        window.history.replaceState(
          null,
          '',
          `${base}/${currentLang}${pathWithoutBase === '/' ? '' : pathWithoutBase}`
        )
      }
    }

    syncFromUrl()
    window.addEventListener('popstate', syncFromUrl)
    return () => window.removeEventListener('popstate', syncFromUrl)
  }, [i18n])

  // Auth State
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

  // Data State (sourced from backend DB)
  const [kitchens, setKitchens] = useState<KitchenProfile[]>([])
  const [adminKitchens, setAdminKitchens] = useState<KitchenProfile[]>([])
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [orders, setOrders] = useState<MasterOrder[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [selectedKitchenId, setSelectedKitchenId] = useState<string>('')
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [bannerAlert, setBannerAlert] = useState<string | null>(null)

  const loadMarketplaceData = useCallback(async () => {
    try {
      const { kitchens: dbKitchens, menuItems: dbItems } = await fetchKitchensFromDb()
      setKitchens(dbKitchens)
      setMenuItems(dbItems)
      if (dbKitchens.length > 0 && !selectedKitchenId) {
        setSelectedKitchenId(dbKitchens[0].id)
      }
      const dbReviews = await fetchReviewsFromDb()
      setReviews(dbReviews)
      setBannerAlert(null)
    } catch {
      setBannerAlert('تعذر الاتصال بقاعدة بيانات الخادم حالياً. يرجى التأكد من تشغيل الخادم.')
    }
  }, [selectedKitchenId])

  const loadUserScopedData = useCallback(async (user: User | null) => {
    if (!user || !getActiveToken()) {
      setOrders([])
      setAdminKitchens([])
      return
    }
    try {
      if (user.role === 'admin') {
        const [allK, allO] = await Promise.all([fetchAllKitchensForAdmin(), fetchAllOrdersForAdmin()])
        setAdminKitchens(allK.kitchens)
        setOrders(allO)
      } else if (user.role === 'kitchen' && user.kitchenId) {
        const kOrders = await fetchKitchenOrdersFromDb(user.kitchenId)
        setOrders(kOrders)
      } else {
        const myOrders = await fetchMyOrdersFromDb()
        setOrders(myOrders)
      }
    } catch {
      // Keep existing state if request fails
    }
  }, [])

  useEffect(() => {
    loadMarketplaceData()
  }, [loadMarketplaceData])

  useEffect(() => {
    if (getActiveToken()) {
      fetchMyProfile()
        .then((u) => {
          setCurrentUser(u)
          loadUserScopedData(u)
        })
        .catch(() => {})
    }
  }, [loadUserScopedData])

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user)
    localStorage.setItem('auth_user', JSON.stringify(user))
    loadUserScopedData(user)
    if (user.role === 'admin') setCurrentView('admin')
    else if (user.role === 'kitchen') setCurrentView('kitchen')
  }

  const handleLogout = () => {
    clearSession()
    setCurrentUser(null)
    setOrders([])
    setAdminKitchens([])
    setCurrentView('marketplace')
  }

  // Single-Kitchen Cart + Kitchen Availability Lock
  const handleAddToCart = (item: MenuItem, kitchen: KitchenProfile) => {
    if (!kitchen.isAvailable) {
      alert('عذراً، هذا المطبخ غير متاح حالياً ولا يمكن إضافة أصناف منه إلى السلة.')
      return
    }

    if (cartItems.length > 0 && cartItems[0].kitchenId !== kitchen.id) {
      const confirmSwitch = window.confirm(
        `السلة تحتوي حالياً على أصناف من "${cartItems[0].kitchenName}". يمكنك الطلب من مطبخ واحد في المرة الواحدة. هل تريد إفراغ السلة والطلب من "${kitchen.businessName.ar}"؟`
      )
      if (!confirmSwitch) return
      setCartItems([
        {
          id: `ci-${Date.now()}`,
          menuItem: item,
          kitchenId: kitchen.id,
          kitchenName: kitchen.businessName.ar,
          quantity: 1,
        },
      ])
      return
    }

    setCartItems((prev) => {
      const existing = prev.find((ci) => ci.menuItem.id === item.id)
      if (existing) {
        return prev.map((ci) =>
          ci.menuItem.id === item.id ? { ...ci, quantity: ci.quantity + 1 } : ci
        )
      }
      return [
        ...prev,
        {
          id: `ci-${Date.now()}`,
          menuItem: item,
          kitchenId: kitchen.id,
          kitchenName: kitchen.businessName.ar,
          quantity: 1,
        },
      ]
    })
  }

  const handleUpdateCartQuantity = (itemId: string, change: number) => {
    setCartItems((prev) =>
      prev
        .map((ci) => (ci.id === itemId ? { ...ci, quantity: ci.quantity + change } : ci))
        .filter((ci) => ci.quantity > 0)
    )
  }

  const handleRemoveCartItem = (itemId: string) => {
    setCartItems((prev) => prev.filter((ci) => ci.id !== itemId))
  }

  const handleOrderPlaced = (newOrder: MasterOrder) => {
    setOrders((prev) => [newOrder, ...prev])
    setCartItems([])
  }

  const handleToggleKitchenAvailability = async (kitchenId: string, isAvailable: boolean) => {
    try {
      await setKitchenAvailability(kitchenId, isAvailable)
      setKitchens((prev) => prev.map((k) => (k.id === kitchenId ? { ...k, isAvailable } : k)))
      setAdminKitchens((prev) => prev.map((k) => (k.id === kitchenId ? { ...k, isAvailable } : k)))
    } catch (err: any) {
      alert(err?.message || 'تعذر تحديث حالة توفر المطبخ')
    }
  }

  const handleApproveKitchen = async (kitchenId: string) => {
    try {
      await approveKitchenByAdmin(kitchenId)
      await loadMarketplaceData()
      await loadUserScopedData(currentUser)
    } catch (err: any) {
      alert(err?.message || 'تعذر اعتماد المطبخ')
    }
  }

  const handleRejectKitchen = async (kitchenId: string) => {
    try {
      await rejectKitchenByAdmin(kitchenId)
      await loadMarketplaceData()
      await loadUserScopedData(currentUser)
    } catch (err: any) {
      alert(err?.message || 'تعذر رفض المطبخ')
    }
  }

  const handleApproveOrder = async (orderId: string) => {
    try {
      const { order } = await approveOrderByKitchen(orderId)
      setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)))
    } catch (err: any) {
      alert(err?.message || 'تعذر الموافقة على الطلب')
    }
  }

  const handleRejectOrder = async (orderId: string) => {
    try {
      await rejectOrderByKitchen(orderId)
      await loadUserScopedData(currentUser)
    } catch (err: any) {
      alert(err?.message || 'تعذر رفض الطلب')
    }
  }

  const handleUpdateOrderStatus = async (
    masterOrderId: string,
    subOrderId: string,
    newStatus: OrderStatus
  ) => {
    try {
      await updateSubOrderStatusInDb(masterOrderId, subOrderId, newStatus)
      setOrders((prev) =>
        prev.map((mo) =>
          mo.id === masterOrderId
            ? {
                ...mo,
                subOrders: mo.subOrders.map((so) =>
                  so.id === subOrderId ? { ...so, status: newStatus } : so
                ),
              }
            : mo
        )
      )
    } catch (err: any) {
      alert(err?.message || 'تعذر تحديث حالة الطلب')
    }
  }

  const selectedKitchen =
    kitchens.find((k) => k.id === selectedKitchenId) ||
    kitchens.find((k) => k.id === currentUser?.kitchenId) ||
    kitchens[0]

  const kitchenForDashboard =
    (currentUser?.kitchenId
      ? kitchens.find((k) => k.id === currentUser.kitchenId) ||
        adminKitchens.find((k) => k.id === currentUser.kitchenId)
      : null) || selectedKitchen

  const pendingOrdersCount = orders.reduce(
    (count, mo) =>
      count + mo.subOrders.filter((so) => so.status === 'PENDING_APPROVAL').length,
    0
  )

  return (
    <div className="min-h-screen bg-[#FBF7F2] dark:bg-[#16090A] text-[#2B1414] dark:text-[#F5EDE4] transition-colors">
      <Navbar
        currentView={currentView}
        onViewChange={setCurrentView}
        cartCount={cartItems.reduce((sum, ci) => sum + ci.quantity, 0)}
        onOpenCart={() => setIsCartOpen(true)}
        pendingOrdersCount={pendingOrdersCount}
        currentUser={currentUser}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onLogout={handleLogout}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      {bannerAlert && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-bold text-center">
            {bannerAlert}
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        {currentView === 'marketplace' && (
          <MarketplaceView
            kitchens={kitchens}
            menuItems={menuItems}
            onSelectKitchen={(id) => {
              setSelectedKitchenId(id)
              setCurrentView('portfolio')
            }}
            onAddToCart={handleAddToCart}
          />
        )}

        {currentView === 'portfolio' && selectedKitchen && (
          <KitchenPortfolioView
            kitchen={selectedKitchen}
            menuItems={menuItems}
            reviews={reviews}
            onBackToMarketplace={() => setCurrentView('marketplace')}
            onAddToCart={handleAddToCart}
          />
        )}

        {currentView === 'my_orders' && (
          <MyOrdersView
            orders={orders}
            onRefreshOrders={() => loadUserScopedData(currentUser)}
            onOrderUpdated={(updated) =>
              setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)))
            }
          />
        )}

        {currentView === 'profile' && currentUser && (
          <MyProfileView
            user={currentUser}
            onProfileUpdated={(updated) => setCurrentUser(updated)}
          />
        )}

        {currentView === 'kitchen' && kitchenForDashboard && (
          <KitchenDashboardView
            kitchen={kitchenForDashboard}
            orders={orders}
            menuItems={menuItems.filter((m) => m.kitchenId === kitchenForDashboard.id)}
            currentUser={currentUser}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onUpdateKitchen={(updated) =>
              setKitchens((prev) => prev.map((k) => (k.id === updated.id ? updated : k)))
            }
            onToggleKitchenAvailability={handleToggleKitchenAvailability}
            onApproveOrder={handleApproveOrder}
            onRejectOrder={handleRejectOrder}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onToggleItemAvailability={(itemId) =>
              setMenuItems((prev) =>
                prev.map((m) => (m.id === itemId ? { ...m, isAvailable: !m.isAvailable } : m))
              )
            }
            onAddMenuItem={(newItem) => setMenuItems((prev) => [newItem, ...prev])}
            onApplyItemDiscount={(itemId, discountPrice) =>
              setMenuItems((prev) =>
                prev.map((m) =>
                  m.id === itemId ? { ...m, discountPrice: discountPrice ?? undefined } : m
                )
              )
            }
          />
        )}

        {currentView === 'admin' && (
          <AdminPanelView
            kitchens={adminKitchens.length > 0 ? adminKitchens : kitchens}
            orders={orders}
            currentUser={currentUser}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onApproveKitchen={handleApproveKitchen}
            onRejectKitchen={handleRejectKitchen}
            onToggleKitchenActive={(id) =>
              setAdminKitchens((prev) =>
                prev.map((k) => (k.id === id ? { ...k, isActive: !k.isActive } : k))
              )
            }
          />
        )}
      </main>

      <CartAndCheckoutDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cartItems={cartItems}
        kitchens={kitchens}
        currentUser={currentUser}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onOrderPlaced={handleOrderPlaced}
        onGoToMyOrders={() => setCurrentView('my_orders')}
      />

      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onLoginSuccess={handleLoginSuccess}
      />
    </div>
  )
}

export default App
