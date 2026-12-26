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
import { OrderDetailsView } from './components/OrderDetailsView'
import { MyProfileView } from './components/MyProfileView'
import {
  fetchKitchensFromDb,
  fetchMyKitchenFromDb,
  fetchAllKitchensForAdmin,
  fetchMyOrdersFromDb,
  fetchKitchenOrdersFromDb,
  fetchAllOrdersForAdmin,
  fetchReviewsFromDb,
  setKitchenAvailability,
  approveKitchenByAdmin,
  rejectKitchenByAdmin,
  addKitchenByAdmin,
  deleteKitchenByAdmin,
  freezeKitchenByAdmin,
  unfreezeKitchenByAdmin,
  payKitchenSubscriptionByCard,
  approveOrderByKitchen,
  rejectOrderByKitchen,
  resolveCancellationByKitchen,
  updateSubOrderStatusInDb,
  clearSession,
  getActiveToken,
  fetchMyProfile,
  fetchMyCartFromDb,
  addCartItemToDb,
  updateCartItemQtyInDb,
  removeCartItemInDb,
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
  const [selectedOrderId, setSelectedOrderId] = useState<string>('')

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

  const [kitchens, setKitchens] = useState<KitchenProfile[]>([])
  const [myOwnedKitchen, setMyOwnedKitchen] = useState<KitchenProfile | null>(null)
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
      setMyOwnedKitchen(null)
      setCartItems([])
      return
    }
    try {
      // Load this account's own private cart from the database
      fetchMyCartFromDb()
        .then((dbCart) => setCartItems(dbCart))
        .catch(() => setCartItems([]))

      if (user.role === 'admin') {
        const [allK, allO] = await Promise.all([fetchAllKitchensForAdmin(), fetchAllOrdersForAdmin()])
        setAdminKitchens(allK.kitchens)
        setOrders(allO)
      } else if (user.role === 'kitchen') {
        const { kitchen: mine, items: myItems } = await fetchMyKitchenFromDb()
        setMyOwnedKitchen(mine)
        if (myItems.length > 0) {
          setMenuItems((prev) => {
            const others = prev.filter((m) => m.kitchenId !== mine.id)
            return [...others, ...myItems]
          })
        }
        const kOrders = await fetchKitchenOrdersFromDb(mine.id)
        setOrders(kOrders)
      } else {
        const myOrders = await fetchMyOrdersFromDb()
        setOrders(myOrders)
      }
    } catch {
      // Keep existing state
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

  // Strict RBAC navigation guard
  const handleViewChange = (view: AppView) => {
    if (view === 'kitchen' && currentUser?.role !== 'kitchen') {
      alert('هذه الصفحة مخصصة لصاحب المطبخ فقط.')
      return
    }
    if (view === 'admin' && currentUser?.role !== 'admin') {
      alert('هذه الصفحة مخصصة لمدير المنصة فقط.')
      return
    }
    setCurrentView(view)
  }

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
    setMyOwnedKitchen(null)
    setCartItems([])
    setIsCartOpen(false)
    setCurrentView('marketplace')
  }

  const handleOpenCart = () => {
    if (!currentUser || !getActiveToken()) {
      alert('يرجى تسجيل الدخول أولاً لعرض سلة التسوق الخاصة بحسابك.')
      setIsAuthModalOpen(true)
      return
    }
    setIsCartOpen(true)
  }

  const handleAddToCart = async (item: MenuItem, kitchen: KitchenProfile) => {
    if (!currentUser || !getActiveToken()) {
      alert('يرجى تسجيل الدخول أولاً لإضافة الأصناف إلى سلتك الخاصة.')
      setIsAuthModalOpen(true)
      return
    }

    if (!kitchen.isAvailable || kitchen.isFrozen) {
      alert('عذراً، هذا المطبخ مغلق أو غير متاح حالياً ولا يمكن إضافة أصناف منه إلى السلة.')
      return
    }

    let replaceKitchen = false
    if (cartItems.length > 0 && cartItems[0].kitchenId !== kitchen.id) {
      const confirmSwitch = window.confirm(
        `السلة تحتوي حالياً على أصناف من "${cartItems[0].kitchenName}". يمكنك الطلب من مطبخ واحد في المرة الواحدة. هل تريد إفراغ السلة والطلب من "${kitchen.businessName.ar}"؟`
      )
      if (!confirmSwitch) return
      replaceKitchen = true
    }

    try {
      const updatedCart = await addCartItemToDb({
        kitchenId: kitchen.id,
        kitchenName: kitchen.businessName.ar,
        menuItemId: item.id,
        quantity: 1,
        replaceKitchen,
      })
      setCartItems(updatedCart)
    } catch (err: any) {
      alert(err?.message || 'تعذر إضافة الصنف إلى سلة حسابك')
    }
  }

  const handleToggleKitchenAvailability = async (kitchenId: string, isAvailable: boolean) => {
    try {
      await setKitchenAvailability(kitchenId, isAvailable)
      setKitchens((prev) => prev.map((k) => (k.id === kitchenId ? { ...k, isAvailable } : k)))
      setMyOwnedKitchen((prev) => (prev && prev.id === kitchenId ? { ...prev, isAvailable } : prev))
    } catch (err: any) {
      alert(err?.message || 'تعذر تحديث حالة توفر المطبخ')
    }
  }

  const handlePaySubscriptionByCard = async (
    kitchenId: string,
    card: { cardHolderName: string; cardNumber: string; expiry: string; cvc: string }
  ) => {
    const res = await payKitchenSubscriptionByCard(kitchenId, card)
    setMyOwnedKitchen(res.kitchen)
    await loadMarketplaceData()
    return res.message
  }

  const selectedKitchen = kitchens.find((k) => k.id === selectedKitchenId) || kitchens[0]
  const otherOpenKitchens = kitchens.filter((k) => k.id !== selectedKitchen?.id && k.isAvailable && !k.isFrozen)

  const pendingOrdersCount = orders.reduce(
    (count, mo) =>
      count + mo.subOrders.filter((so) => so.status === 'PENDING_APPROVAL').length,
    0
  )

  return (
    <div className="min-h-screen bg-[#FBF7F2] dark:bg-[#16090A] text-[#2B1414] dark:text-[#F5EDE4] transition-colors">
      <Navbar
        currentView={currentView}
        onViewChange={handleViewChange}
        cartCount={currentUser ? cartItems.reduce((sum, ci) => sum + ci.quantity, 0) : 0}
        onOpenCart={handleOpenCart}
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
            otherOpenKitchens={otherOpenKitchens}
            menuItems={menuItems}
            reviews={reviews}
            onBackToMarketplace={() => setCurrentView('marketplace')}
            onSelectKitchen={(id) => setSelectedKitchenId(id)}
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
            onOpenOrderDetails={(orderId) => {
              setSelectedOrderId(orderId)
              setCurrentView('order_details')
            }}
          />
        )}

        {currentView === 'order_details' && selectedOrderId && (
          <OrderDetailsView
            orderId={selectedOrderId}
            initialOrder={orders.find((o) => o.id === selectedOrderId)}
            onBack={() => setCurrentView('my_orders')}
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

        {currentView === 'kitchen' && myOwnedKitchen && (
          <KitchenDashboardView
            kitchen={myOwnedKitchen}
            orders={orders}
            menuItems={menuItems.filter((m) => m.kitchenId === myOwnedKitchen.id)}
            currentUser={currentUser}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onUpdateKitchen={(updated) => setMyOwnedKitchen(updated)}
            onToggleKitchenAvailability={handleToggleKitchenAvailability}
            onPaySubscriptionByCard={handlePaySubscriptionByCard}
            onApproveOrder={async (orderId) => {
              const { order } = await approveOrderByKitchen(orderId)
              setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)))
            }}
            onRejectOrder={async (orderId) => {
              await rejectOrderByKitchen(orderId)
              await loadUserScopedData(currentUser)
            }}
            onResolveCancelRequest={async (orderId, approveCancel) => {
              const { order } = await resolveCancellationByKitchen(orderId, approveCancel)
              setOrders((prev) => prev.map((o) => (o.id === order.id ? order : o)))
            }}
            onUpdateOrderStatus={async (masterId, subId, newStatus: OrderStatus) => {
              await updateSubOrderStatusInDb(masterId, subId, newStatus)
              setOrders((prev) =>
                prev.map((mo) =>
                  mo.id === masterId
                    ? {
                        ...mo,
                        subOrders: mo.subOrders.map((so) =>
                          so.id === subId ? { ...so, status: newStatus } : so
                        ),
                      }
                    : mo
                )
              )
            }}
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
            kitchens={adminKitchens}
            orders={orders}
            currentUser={currentUser}
            onOpenAuthModal={() => setIsAuthModalOpen(true)}
            onApproveKitchen={async (id) => {
              await approveKitchenByAdmin(id)
              await loadMarketplaceData()
              await loadUserScopedData(currentUser)
            }}
            onRejectKitchen={async (id) => {
              await rejectKitchenByAdmin(id)
              await loadMarketplaceData()
              await loadUserScopedData(currentUser)
            }}
            onAddKitchen={async (payload) => {
              await addKitchenByAdmin(payload)
              await loadMarketplaceData()
              await loadUserScopedData(currentUser)
            }}
            onDeleteKitchen={async (id) => {
              await deleteKitchenByAdmin(id)
              await loadMarketplaceData()
              await loadUserScopedData(currentUser)
            }}
            onFreezeKitchen={async (id) => {
              await freezeKitchenByAdmin(id)
              await loadMarketplaceData()
              await loadUserScopedData(currentUser)
            }}
            onUnfreezeKitchen={async (id) => {
              await unfreezeKitchenByAdmin(id)
              await loadMarketplaceData()
              await loadUserScopedData(currentUser)
            }}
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
        onUpdateQuantity={async (itemId, change) => {
          const target = cartItems.find((ci) => ci.id === itemId)
          if (!target) return
          try {
            const updatedCart = await updateCartItemQtyInDb(itemId, target.quantity + change)
            setCartItems(updatedCart)
          } catch (err: any) {
            alert(err?.message || 'تعذر تحديث الكمية')
          }
        }}
        onRemoveItem={async (itemId) => {
          try {
            const updatedCart = await removeCartItemInDb(itemId)
            setCartItems(updatedCart)
          } catch (err: any) {
            alert(err?.message || 'تعذر حذف الصنف من السلة')
          }
        }}
        onOrderPlaced={(newOrder) => {
          setOrders((prev) => [newOrder, ...prev])
          setCartItems([])
        }}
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
