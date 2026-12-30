import { useCallback, useEffect, useMemo, useState } from 'react'
import './App.css'
import AdminView from './components/AdminView'
import AnalyticsView from './components/AnalyticsView'
import AuthModal from './components/AuthModal'
import HomeView from './components/HomeView'
import {
  GridIcon,
  HeartIcon,
  HomeIcon,
  MapPinIcon,
  MessageIcon,
  PlusIcon,
  SearchIcon,
  UserIcon,
} from './components/Icons'
import MarketplaceView from './components/MarketplaceView'
import MessagesView from './components/MessagesView'
import ProductDetailView from './components/ProductDetailView'
import ProfileView from './components/ProfileView'
import SellModal from './components/SellModal'
import { DEFAULT_CATEGORIES } from './data/mockData'
import {
  PRODUCTS_PAGE_SIZE,
  createInquiry,
  createProduct,
  deleteProduct,
  fetchCategories,
  fetchInquiries,
  fetchProducts,
  fetchSavedProductIds,
  reportProduct,
  subscribeToInquiries,
  toggleProductSold,
  toggleSavedProduct,
  updateProduct,
  updateProductStatus,
} from './services/marketplaceApi'
import { supabase } from './supabaseClient'

const STORAGE_LOCAL_PRODUCTS = 'umt_campus_mart_my_products_v1'
const STORAGE_CACHED_PRODUCTS = 'umt_campus_mart_cached_products_v1'
const STORAGE_SAVED_IDS = 'umt_campus_mart_saved_ids_v1'
const STORAGE_LOCAL_MESSAGES = 'umt_campus_mart_messages_v1'
const STORAGE_CHAT_READ_AT = 'umt_campus_mart_chat_read_at_v1'

const ADMIN_EMAIL = 'f2023266012@umt.edu.pk'

function isUmtEmail(email) {
  return typeof email === 'string' && email.toLowerCase().endsWith('@umt.edu.pk')
}

function isAdminEmail(email) {
  return typeof email === 'string' && email.trim().toLowerCase() === ADMIN_EMAIL
}

function getMessagesStorageKey(userId) {
  return userId ? `${STORAGE_LOCAL_MESSAGES}_${userId}` : STORAGE_LOCAL_MESSAGES
}

function getChatReadKey(userId) {
  return userId ? `${STORAGE_CHAT_READ_AT}_${userId}` : STORAGE_CHAT_READ_AT
}

function nowMs() {
  return Date.now()
}

function loadStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export default function App() {
  const [user, setUser] = useState(null)
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES)
  const [dbProducts, setDbProducts] = useState(() =>
    loadStoredJson(STORAGE_CACHED_PRODUCTS, [])
  )
  const [dbReady, setDbReady] = useState(true)
  const [loadingProducts, setLoadingProducts] = useState(
    () => loadStoredJson(STORAGE_CACHED_PRODUCTS, []).length === 0
  )
  const [hasMoreProducts, setHasMoreProducts] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)

  const [localProducts, setLocalProducts] = useState(() =>
    loadStoredJson(STORAGE_LOCAL_PRODUCTS, [])
  )
  const [savedIds, setSavedIds] = useState(() =>
    loadStoredJson(STORAGE_SAVED_IDS, [])
  )
  const [messages, setMessages] = useState([])
  const [lastReadChatAt, setLastReadChatAt] = useState(0)

  const [activeView, setActiveView] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    const viewParam = params.get('view')
    const allowed = new Set(['home', 'marketplace', 'messages', 'profile', 'analytics', 'admin'])
    return viewParam && allowed.has(viewParam) ? viewParam : 'home'
  })
  const [selectedProduct, setSelectedProduct] = useState(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [selectedCondition, setSelectedCondition] = useState('All')
  const [selectedSpot, setSelectedSpot] = useState('All')
  const [sortBy, setSortBy] = useState('newest')
  const [activeTab, setActiveTab] = useState('all')

  const [isSellOpen, setIsSellOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [authModalState, setAuthModalState] = useState({
    open: false,
    prompt: '',
    mode: 'signin',
  })
  const [toast, setToast] = useState('')

  const loadMarketplace = useCallback(async (activeUser) => {
    const [catNames, { products, hasMore, error }] = await Promise.all([
      fetchCategories(),
      fetchProducts(activeUser?.id, { offset: 0, limit: PRODUCTS_PAGE_SIZE }),
    ])

    if (catNames.length > 0) {
      setCategories(Array.from(new Set([...DEFAULT_CATEGORIES, ...catNames])))
    }

    if (error) {
      setDbReady(false)
      setDbProducts([])
      setHasMoreProducts(false)
    } else {
      setDbReady(true)
      const loaded = products || []
      setDbProducts(loaded)
      try {
        localStorage.setItem(STORAGE_CACHED_PRODUCTS, JSON.stringify(loaded))
      } catch {
        // Ignore storage quota errors
      }
      setHasMoreProducts(Boolean(hasMore))
      const params = new URLSearchParams(window.location.search)
      const itemId = params.get('item')
      if (itemId) {
        const found = loaded.find((p) => String(p.id) === itemId)
        if (found) {
          setSelectedProduct(found)
          setActiveView('detail')
        }
      }
    }

    setLoadingProducts(false)

    if (activeUser?.id) {
      const [dbSaved, { messages: dbMessages }] = await Promise.all([
        fetchSavedProductIds(activeUser.id),
        fetchInquiries(activeUser.id),
      ])
      setSavedIds(dbSaved)
      const localSavedMsgs = loadStoredJson(getMessagesStorageKey(activeUser.id), [])
      const mergedMsgs = [...dbMessages]
      localSavedMsgs.forEach((m) => {
        if (!mergedMsgs.some((dbM) => dbM.id === m.id)) {
          mergedMsgs.push(m)
        }
      })
      setMessages(mergedMsgs)
      const savedReadAt = Number(localStorage.getItem(getChatReadKey(activeUser.id)) || 0)
      setLastReadChatAt(Number.isFinite(savedReadAt) ? savedReadAt : 0)
    } else {
      setMessages([])
      setLastReadChatAt(0)
    }
  }, [])

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      const activeUser = data?.session?.user || null
      if (activeUser && !isUmtEmail(activeUser.email)) {
        supabase.auth.signOut()
        setUser(null)
        loadMarketplace(null)
        return
      }
      setUser(activeUser)
      loadMarketplace(activeUser)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION') return
      const activeUser = session?.user || null
      if (activeUser && !isUmtEmail(activeUser.email)) {
        supabase.auth.signOut()
        setUser(null)
        setToast('Only @umt.edu.pk student accounts are allowed')
        loadMarketplace(null)
        return
      }
      setUser(activeUser)
      if (event === 'PASSWORD_RECOVERY') {
        setAuthModalState({
          open: true,
          prompt: 'Enter a new password for your UMT Mart account.',
          mode: 'update-password',
        })
      }
      loadMarketplace(activeUser)
    })

    return () => {
      mounted = false
      listener?.subscription?.unsubscribe()
    }
  }, [loadMarketplace])

  useEffect(() => {
    if (!user?.id || !dbReady) return undefined
    const unsubscribe = subscribeToInquiries(user.id, (newMsg) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === newMsg.id)) return prev
        return [...prev, newMsg]
      })
      if (newMsg.sender_id !== user.id) {
        if (activeView === 'messages') {
          const now = Date.now()
          setLastReadChatAt(now)
          localStorage.setItem(getChatReadKey(user.id), String(now))
        } else {
          setToast(`New message from ${newMsg.sender_name || 'a UMT student'}`)
        }
      }
    })
    return unsubscribe
  }, [user?.id, dbReady, activeView])

  useEffect(() => {
    localStorage.setItem(STORAGE_LOCAL_PRODUCTS, JSON.stringify(localProducts))
  }, [localProducts])

  useEffect(() => {
    if (!user?.id || !dbReady) return
    try {
      localStorage.setItem(STORAGE_CACHED_PRODUCTS, JSON.stringify(dbProducts))
    } catch {
      // Ignore storage quota errors
    }
  }, [dbProducts, user?.id, dbReady])

  useEffect(() => {
    if (!user?.id) return
    localStorage.setItem(getMessagesStorageKey(user.id), JSON.stringify(messages))
  }, [messages, user?.id])

  useEffect(() => {
    if (!user) {
      localStorage.setItem(STORAGE_SAVED_IDS, JSON.stringify(savedIds))
    }
  }, [savedIds, user])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), 3000)
    return () => clearTimeout(timer)
  }, [toast])

  const isAdmin = isAdminEmail(user?.email)

  const allProducts = useMemo(() => {
    if (dbReady) {
      return dbProducts
    }
    return localProducts
  }, [dbReady, dbProducts, localProducts])

  const activeProducts = useMemo(
    () =>
      allProducts.filter(
        (item) => !item.isSold && (item.status || 'approved') === 'approved'
      ),
    [allProducts]
  )

  const pendingCount = useMemo(
    () => allProducts.filter((item) => item.status === 'pending').length,
    [allProducts]
  )

  const unreadMessagesCount = useMemo(() => {
    if (!user?.id) return 0
    return messages.filter((msg) => {
      if (msg.sender_id === user.id) return false
      const ts = msg.created_at ? new Date(msg.created_at).getTime() : 0
      return ts > lastReadChatAt
    }).length
  }, [messages, user, lastReadChatAt])

  const myActiveProducts = useMemo(
    () => allProducts.filter((item) => item.isMine && !item.isSold),
    [allProducts]
  )

  const mySoldProducts = useMemo(
    () => allProducts.filter((item) => item.isMine && item.isSold),
    [allProducts]
  )

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const min = minPrice !== '' ? Number(minPrice) : null
    const max = maxPrice !== '' ? Number(maxPrice) : null

    const list = activeProducts.filter((item) => {
      if (activeTab === 'saved' && !savedIds.includes(item.id)) return false
      if (activeTab === 'mine' && !item.isMine) return false

      if (selectedCategory !== 'All' && item.category !== selectedCategory) {
        return false
      }
      if (selectedCondition !== 'All' && item.condition !== selectedCondition) {
        return false
      }
      if (selectedSpot !== 'All' && item.meetupSpot !== selectedSpot) {
        return false
      }
      if (min !== null && item.price < min) return false
      if (max !== null && item.price > max) return false

      if (!query) return true
      return (
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.meetupSpot.toLowerCase().includes(query) ||
        item.sellerName.toLowerCase().includes(query)
      )
    })

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price)
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price)
    }
    return list
  }, [
    activeProducts,
    activeTab,
    savedIds,
    selectedCategory,
    selectedCondition,
    selectedSpot,
    minPrice,
    maxPrice,
    searchQuery,
    sortBy,
  ])

  const relatedProducts = useMemo(() => {
    if (!selectedProduct) return []
    const sameCat = activeProducts.filter(
      (p) => p.id !== selectedProduct.id && p.category === selectedProduct.category
    )
    if (sameCat.length >= 4) return sameCat.slice(0, 4)
    const others = activeProducts.filter(
      (p) => p.id !== selectedProduct.id && p.category !== selectedProduct.category
    )
    return [...sameCat, ...others].slice(0, 4)
  }, [activeProducts, selectedProduct])

  useEffect(() => {
    if (!window.history.state?.view) {
      const params = new URLSearchParams(window.location.search)
      const initialItem = params.get('item')
      const initialView = initialItem ? 'detail' : params.get('view') || 'home'
      window.history.replaceState(
        { view: initialView, itemId: initialItem },
        '',
        window.location.href
      )
    }

    function handlePopState(event) {
      const state = event.state || {}
      const params = new URLSearchParams(window.location.search)
      const nextItemId = state.itemId || params.get('item')
      const nextView = state.view || (nextItemId ? 'detail' : params.get('view') || 'home')

      setIsSellOpen(false)
      setEditingProduct(null)
      setAuthModalState({ open: false, prompt: '' })

      if (nextView === 'detail' && nextItemId) {
        const found = allProducts.find((p) => String(p.id) === String(nextItemId))
        if (found) {
          setSelectedProduct(found)
          setActiveView('detail')
          return
        }
      }

      setSelectedProduct(null)
      setActiveView(nextView === 'detail' ? 'home' : nextView)
    }

    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [allProducts])

  function navigateTo(view, { push = true, itemId = null } = {}) {
    setActiveView(view)
    if (view === 'messages' && user?.id) {
      const now = nowMs()
      setLastReadChatAt(now)
      localStorage.setItem(getChatReadKey(user.id), String(now))
    }

    const url = new URL(window.location.href)
    if (view === 'detail' && itemId) {
      url.searchParams.delete('view')
      url.searchParams.set('item', String(itemId))
    } else if (view === 'home') {
      url.searchParams.delete('item')
      url.searchParams.delete('view')
    } else {
      url.searchParams.delete('item')
      url.searchParams.set('view', view)
    }

    const nextUrl = url.pathname + url.search
    if (push) {
      window.history.pushState({ view, itemId }, '', nextUrl)
    } else {
      window.history.replaceState({ view, itemId }, '', nextUrl)
    }

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleSelectProduct(product) {
    setSelectedProduct(product)
    navigateTo('detail', { push: true, itemId: String(product.id) })
  }

  function handleSearchSubmit(e) {
    e.preventDefault()
    setActiveTab('all')
    navigateTo('marketplace')
  }

  function handleSelectCategory(category) {
    setSelectedCategory(category)
    setActiveTab('all')
    navigateTo('marketplace')
  }

  function handleOpenSell() {
    if (dbReady && !user) {
      setAuthModalState({
        open: true,
        prompt: 'Sign in with your UMT email to post an ad.',
      })
      return
    }
    setIsSellOpen(true)
  }

  async function handleToggleSave(id) {
    const isCurrentlySaved = savedIds.includes(id)
    const shouldSave = !isCurrentlySaved

    setSavedIds((prev) =>
      shouldSave ? [...prev, id] : prev.filter((item) => item !== id)
    )

    if (user && dbReady && !String(id).startsWith('p-')) {
      const { error } = await toggleSavedProduct(user.id, id, shouldSave)
      if (error) {
        setSavedIds((prev) =>
          isCurrentlySaved ? [...prev, id] : prev.filter((item) => item !== id)
        )
        setToast('Could not update wishlist')
        return
      }
    }

    setToast(shouldSave ? 'Saved to wishlist' : 'Removed from wishlist')
  }

  async function handleSaveListing(productInput) {
    if (editingProduct) {
      if (user && dbReady && !String(editingProduct.id).startsWith('p-')) {
        const { product, error } = await updateProduct(
          editingProduct.id,
          productInput,
          user
        )
        if (error || !product) {
          throw new Error(error?.message || 'Failed to update listing in Supabase')
        }
        setDbProducts((prev) =>
          prev.map((item) => (item.id === product.id ? product : item))
        )
        setSelectedProduct(product)
        setEditingProduct(null)
        setIsSellOpen(false)
        setToast('Listing updated')
        return
      }

      const updatedLocal = {
        ...editingProduct,
        ...productInput,
      }
      setLocalProducts((prev) =>
        prev.map((item) => (item.id === editingProduct.id ? updatedLocal : item))
      )
      setSelectedProduct(updatedLocal)
      setEditingProduct(null)
      setIsSellOpen(false)
      setToast('Listing updated')
      return
    }

    if (user && dbReady) {
      const initialStatus = isAdmin ? 'approved' : 'pending'
      const { product, error } = await createProduct(
        productInput,
        user,
        initialStatus
      )
      if (error || !product) {
        throw new Error(error?.message || 'Failed to save listing to Supabase')
      }
      setDbProducts((prev) => [product, ...prev])
      setIsSellOpen(false)
      if (isAdmin) {
        setActiveTab('all')
        setSelectedCategory('All')
        setSelectedSpot('All')
        navigateTo('marketplace')
        setToast('Your ad is now live!')
      } else {
        navigateTo('profile')
        setToast('Listing submitted! Waiting for admin approval.')
      }
      return
    }

    const fallbackProduct = {
      ...productInput,
      id: `p-${nowMs()}`,
      status: isAdmin ? 'approved' : 'pending',
      postedAt: 'Just now',
      isMine: true,
    }
    setLocalProducts((prev) => [fallbackProduct, ...prev])
    setIsSellOpen(false)
    setActiveTab('all')
    setSelectedCategory('All')
    setSelectedSpot('All')
    navigateTo('marketplace')
    setToast('Your ad is now live!')
  }

  async function handleUpdateStatus(product, nextStatus) {
    if (!isAdmin) return
    if (dbReady && !String(product.id).startsWith('p-')) {
      const { product: updated, error } = await updateProductStatus(
        product.id,
        nextStatus,
        user.id
      )
      if (error || !updated) {
        setToast('Could not update listing status')
        return
      }
      setDbProducts((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
      setToast(
        nextStatus === 'approved' ? 'Listing approved & now live!' : 'Listing rejected'
      )
      return
    }
    setLocalProducts((prev) =>
      prev.map((item) =>
        item.id === product.id ? { ...item, status: nextStatus } : item
      )
    )
    setToast(
      nextStatus === 'approved' ? 'Listing approved & now live!' : 'Listing rejected'
    )
  }

  async function handleToggleSold(product) {
    const nextSold = !product.isSold

    if (user && dbReady && !String(product.id).startsWith('p-')) {
      const { product: updated, error } = await toggleProductSold(
        product.id,
        nextSold,
        user.id
      )
      if (!error && updated) {
        setDbProducts((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        )
        setSelectedProduct(updated)
        setToast(nextSold ? 'Marked as sold' : 'Listing is available again')
        return
      }
    }

    setLocalProducts((prev) =>
      prev.map((item) =>
        item.id === product.id ? { ...item, isSold: nextSold } : item
      )
    )
    setSelectedProduct((prev) =>
      prev && prev.id === product.id ? { ...prev, isSold: nextSold } : prev
    )
    setToast(nextSold ? 'Marked as sold' : 'Listing is available again')
  }

  async function handleDeleteMine(id) {
    const target = allProducts.find((item) => item.id === id)
    if (user && dbReady && !String(id).startsWith('p-')) {
      const { error } = await deleteProduct(id, target?.images || [])
      if (error) {
        setToast('Could not remove listing')
        return
      }
      setDbProducts((prev) => prev.filter((item) => item.id !== id))
    } else {
      setLocalProducts((prev) => prev.filter((item) => item.id !== id))
    }
    setSelectedProduct(null)
    navigateTo('marketplace')
    setToast('Listing deleted')
  }

  async function handleSendInquiry(product, message) {
    if (!user) {
      setAuthModalState({
        open: true,
        prompt: 'Sign in with your @umt.edu.pk email to message sellers.',
      })
      return
    }
    if (dbReady && !String(product.id).startsWith('p-')) {
      const { messageRow, error } = await createInquiry(
        product.id,
        user,
        product.userId,
        message
      )
      if (!error && messageRow) {
        setMessages((prev) =>
          prev.some((m) => m.id === messageRow.id) ? prev : [...prev, messageRow]
        )
        setToast(`Message sent to ${product.sellerName}`)
        return
      }
    }
    setMessages((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        product_id: product.id,
        productTitle: product.title,
        sellerName: product.sellerName,
        sender_id: user.id,
        recipient_id: product.userId || 'seller',
        message,
        timeLabel: 'Just now',
      },
    ])
    setToast(`Message sent to ${product.sellerName}`)
  }

  async function handleSendReply(thread, message) {
    if (!user) return
    if (dbReady && !String(thread.productId).startsWith('p-')) {
      const { messageRow, error } = await createInquiry(
        thread.productId,
        user,
        thread.otherUserId,
        message
      )
      if (!error && messageRow) {
        setMessages((prev) =>
          prev.some((m) => m.id === messageRow.id) ? prev : [...prev, messageRow]
        )
        return
      }
    }
    setMessages((prev) => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        product_id: thread.productId,
        productTitle: thread.productTitle,
        sellerName: thread.otherName,
        sender_id: user.id,
        recipient_id: thread.otherUserId,
        message,
        timeLabel: 'Just now',
      },
    ])
  }

  async function handleShareProduct(product) {
    const url = new URL(window.location.href)
    url.searchParams.set('item', String(product.id))
    const shareUrl = url.toString()

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${product.title} — UMT Campus Mart`,
          url: shareUrl,
        })
        return
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl)
      setToast('Listing link copied to clipboard')
    } catch {
      setToast('Copy the link from your browser address bar')
    }
  }

  async function handleCopyContact(contactText) {
    try {
      await navigator.clipboard.writeText(contactText)
      setToast('Contact copied to clipboard')
    } catch {
      setToast('Could not copy contact')
    }
  }

  async function handleReportProduct(product, reason) {
    if (!user) {
      setAuthModalState({
        open: true,
        prompt: 'Sign in with your @umt.edu.pk email to report a listing.',
      })
      return
    }
    if (dbReady && !String(product.id).startsWith('p-')) {
      const { error } = await reportProduct(product.id, user, reason)
      if (error) {
        setToast(
          error.code === '23505'
            ? 'You already reported this listing'
            : 'Could not submit report'
        )
        return
      }
    }
    setToast('Report submitted. Thank you for keeping UMT Mart safe.')
  }

  async function handleSignOut() {
    if (user?.id) {
      localStorage.removeItem(getMessagesStorageKey(user.id))
    }
    localStorage.removeItem(STORAGE_LOCAL_MESSAGES)
    localStorage.removeItem(STORAGE_CACHED_PRODUCTS)
    await supabase.auth.signOut()
    setDbProducts([])
    setMessages([])
    setSavedIds(loadStoredJson(STORAGE_SAVED_IDS, []))
    setToast('Signed out')
  }

  async function handleLoadMoreProducts() {
    if (!dbReady || loadingMore || !hasMoreProducts) return
    setLoadingMore(true)
    const { products, hasMore, error } = await fetchProducts(user?.id, {
      offset: dbProducts.length,
      limit: PRODUCTS_PAGE_SIZE,
    })
    if (!error && Array.isArray(products)) {
      setDbProducts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id))
        const next = products.filter((p) => !existingIds.has(p.id))
        return [...prev, ...next]
      })
      setHasMoreProducts(Boolean(hasMore))
    }
    setLoadingMore(false)
  }

  function resetFilters() {
    setSearchQuery('')
    setSelectedCategory('All')
    setMinPrice('')
    setMaxPrice('')
    setSelectedCondition('All')
    setSelectedSpot('All')
    setSortBy('newest')
    setActiveTab('all')
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-main">
          <button
            type="button"
            className="brand"
            onClick={() => navigateTo('home')}
          >
            <img
              src="/favicon.svg"
              alt="Campus Mart logo"
              className="brand-mark"
              style={{ objectFit: 'cover' }}
            />
            <span className="brand-name">Campus Mart</span>
          </button>

          <div className="campus-badge">
            <MapPinIcon size={13} />
            UMT Lahore
          </div>

          <form className="header-search" onSubmit={handleSearchSubmit}>
            <span className="search-icon">
              <SearchIcon size={17} />
            </span>
            <input
              type="search"
              className="search-input"
              placeholder="Find books, electronics, furniture and more..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                if (activeView !== 'marketplace' && e.target.value.trim()) {
                  navigateTo('marketplace')
                }
              }}
            />
          </form>

          <div className="header-nav-actions">
            <button
              type="button"
              className={`icon-nav-btn ${
                activeView === 'marketplace' && activeTab === 'saved' ? 'active' : ''
              }`}
              onClick={() => {
                setActiveTab('saved')
                navigateTo('marketplace')
              }}
            >
              <HeartIcon size={17} />
              Wishlist
              {savedIds.length > 0 && (
                <span className="nav-count-badge">{savedIds.length}</span>
              )}
            </button>

            <button
              type="button"
              className={`icon-nav-btn ${activeView === 'messages' ? 'active' : ''}`}
              onClick={() => navigateTo('messages')}
            >
              <MessageIcon size={17} />
              Messages
              {unreadMessagesCount > 0 && (
                <span className="nav-count-badge">{unreadMessagesCount}</span>
              )}
            </button>

            <button
              type="button"
              className={`icon-nav-btn ${activeView === 'profile' ? 'active' : ''}`}
              onClick={() => {
                if (!user) {
                  setAuthModalState({ open: true, prompt: '' })
                } else {
                  navigateTo('profile')
                }
              }}
            >
              <UserIcon size={17} />
              {user
                ? user.user_metadata?.full_name?.split(' ')[0] || 'Profile'
                : 'Sign In'}
            </button>

            <button
              type="button"
              className={`icon-nav-btn ${activeView === 'analytics' ? 'active' : ''}`}
              onClick={() => navigateTo('analytics')}
            >
              Reports
            </button>

            {isAdmin && (
              <button
                type="button"
                className={`icon-nav-btn ${activeView === 'admin' ? 'active' : ''}`}
                onClick={() => navigateTo('admin')}
              >
                Admin
                {pendingCount > 0 && (
                  <span className="nav-count-badge">{pendingCount}</span>
                )}
              </button>
            )}

            <button
              type="button"
              className="btn btn-coral btn-sm"
              onClick={handleOpenSell}
            >
              <PlusIcon size={15} />
              SELL
            </button>
          </div>
        </div>

        <nav className="cat-strip" aria-label="Category navigation">
          <div className="cat-strip-inner">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cat-strip-btn ${
                  activeView === 'marketplace' && selectedCategory === cat ? 'active' : ''
                }`}
                onClick={() => handleSelectCategory(cat)}
              >
                {cat === 'All' ? 'All Categories' : cat}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main className="page-container">
        {activeView === 'home' && (
          <HomeView
            products={activeProducts}
            categories={categories}
            savedIds={savedIds}
            loading={loadingProducts}
            user={user}
            onSignIn={() => setAuthModalState({ open: true, prompt: '' })}
            onToggleSave={handleToggleSave}
            onSelectProduct={handleSelectProduct}
            onExploreMarketplace={() => {
              setActiveTab('all')
              navigateTo('marketplace')
            }}
            onSelectCategory={handleSelectCategory}
            onStartSelling={handleOpenSell}
          />
        )}

        {activeView === 'marketplace' && (
          <MarketplaceView
            categories={categories}
            filteredProducts={filteredProducts}
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            minPrice={minPrice}
            onMinPriceChange={setMinPrice}
            maxPrice={maxPrice}
            onMaxPriceChange={setMaxPrice}
            selectedCondition={selectedCondition}
            onConditionChange={setSelectedCondition}
            selectedSpot={selectedSpot}
            onSpotChange={setSelectedSpot}
            sortBy={sortBy}
            onSortChange={setSortBy}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onSelectProduct={handleSelectProduct}
            onResetFilters={resetFilters}
            loading={loadingProducts}
            user={user}
            onSignIn={() => setAuthModalState({ open: true, prompt: '', mode: 'signin' })}
            hasMore={hasMoreProducts}
            loadingMore={loadingMore}
            onLoadMore={handleLoadMoreProducts}
          />
        )}

        {activeView === 'detail' && selectedProduct && (
          <ProductDetailView
            key={selectedProduct.id}
            product={selectedProduct}
            relatedProducts={relatedProducts}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onEditMine={(product) => {
              setEditingProduct(product)
              setIsSellOpen(true)
            }}
            onToggleSold={handleToggleSold}
            onDeleteMine={handleDeleteMine}
            onSendInquiry={handleSendInquiry}
            onShare={handleShareProduct}
            onCopyContact={handleCopyContact}
            onReport={handleReportProduct}
            onSelectProduct={handleSelectProduct}
            onBack={() => navigateTo('marketplace')}
          />
        )}

        {activeView === 'messages' && (
          <MessagesView
            messages={messages}
            user={user}
            onSendReply={handleSendReply}
            onSignIn={() => setAuthModalState({ open: true, prompt: '' })}
            onBrowseMarketplace={() => {
              setActiveTab('all')
              navigateTo('marketplace')
            }}
          />
        )}

        {activeView === 'analytics' && (
          <AnalyticsView
            user={user}
            onSignIn={() => setAuthModalState({ open: true, prompt: '' })}
          />
        )}

        {activeView === 'admin' && isAdmin && (
          <AdminView
            products={allProducts}
            onApprove={(product) => handleUpdateStatus(product, 'approved')}
            onReject={(product) => handleUpdateStatus(product, 'rejected')}
            onDelete={handleDeleteMine}
            onSelectProduct={handleSelectProduct}
          />
        )}

        {activeView === 'profile' && (
          <ProfileView
            user={user}
            isAdmin={isAdmin}
            pendingCount={pendingCount}
            onOpenAdmin={() => navigateTo('admin')}
            onOpenReports={() => navigateTo('analytics')}
            myActiveProducts={myActiveProducts}
            mySoldProducts={mySoldProducts}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onSelectProduct={handleSelectProduct}
            onStartSelling={handleOpenSell}
            onSignIn={() => setAuthModalState({ open: true, prompt: '' })}
            onSignOut={handleSignOut}
            onProfileUpdated={(updatedUser) => {
              setUser(updatedUser)
              setToast('Profile updated')
            }}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <span>Campus Mart · University of Management and Technology (UMT)</span>
          <span>Built by Hassan Ali</span>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-nav-item ${activeView === 'home' ? 'active' : ''}`}
          onClick={() => navigateTo('home')}
        >
          <HomeIcon size={18} />
          <span>Home</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${
            activeView === 'marketplace' && activeTab === 'all' ? 'active' : ''
          }`}
          onClick={() => {
            setActiveTab('all')
            navigateTo('marketplace')
          }}
        >
          <GridIcon size={18} />
          <span>Categories</span>
        </button>

        <button
          type="button"
          className="mobile-nav-item"
          onClick={handleOpenSell}
        >
          <span className="mobile-sell-pill">+ SELL</span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeView === 'messages' ? 'active' : ''}`}
          onClick={() => navigateTo('messages')}
        >
          <MessageIcon size={18} />
          <span>
            Chats{unreadMessagesCount > 0 ? ` (${unreadMessagesCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          className={`mobile-nav-item ${activeView === 'profile' ? 'active' : ''}`}
          onClick={() => {
            if (!user) {
              setAuthModalState({ open: true, prompt: '' })
            } else {
              navigateTo('profile')
            }
          }}
        >
          <UserIcon size={18} />
          <span>Profile</span>
        </button>
      </nav>

      {isSellOpen && (
        <SellModal
          categories={categories}
          user={user}
          initialProduct={editingProduct}
          onClose={() => {
            setIsSellOpen(false)
            setEditingProduct(null)
          }}
          onCreate={handleSaveListing}
        />
      )}

      {authModalState.open && (
        <AuthModal
          key={authModalState.mode || 'signin'}
          initialPrompt={authModalState.prompt}
          initialMode={authModalState.mode || 'signin'}
          onClose={() => setAuthModalState({ open: false, prompt: '', mode: 'signin' })}
          onSuccess={(signedInUser, customMessage) => {
            setUser(signedInUser)
            setAuthModalState({ open: false, prompt: '', mode: 'signin' })
            setToast(customMessage || 'Signed in successfully')
          }}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  )
}
