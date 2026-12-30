import { supabase } from '../supabaseClient'

export function formatRelativeTime(isoDate) {
  if (!isoDate) return 'Just now'
  const diffMs = Date.now() - new Date(isoDate).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

export function mapDbProduct(row, currentUserId) {
  const images =
    Array.isArray(row.images) && row.images.length > 0
      ? row.images
      : row.image_url
        ? [row.image_url]
        : []

  return {
    id: row.id,
    userId: row.user_id,
    title: row.title || 'Untitled Listing',
    price: Number(row.price) || 0,
    category: row.category || 'Other',
    condition: row.condition || 'Good',
    meetupSpot: row.meetup_spot || 'UMT Campus',
    description: row.description || '',
    sellerName: row.seller_name || 'UMT Student',
    sellerDept: row.seller_dept || 'UMT Student',
    contact: row.contact || '',
    imageUrl: images[0] || row.image_url || '',
    images,
    isSold: Boolean(row.is_sold),
    status: row.status || 'approved',
    postedAt: formatRelativeTime(row.created_at),
    isMine: Boolean(currentUserId && row.user_id === currentUserId),
  }
}

export async function fetchCategories() {
  const { data, error } = await supabase
    .from('categories')
    .select('name')
    .order('name', { ascending: true })

  if (error || !Array.isArray(data)) return []
  return data.map((c) => c.name).filter(Boolean)
}

export const PRODUCTS_PAGE_SIZE = 24

export async function fetchProducts(
  currentUserId,
  { offset = 0, limit = PRODUCTS_PAGE_SIZE } = {}
) {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  if (error) {
    return { products: null, hasMore: false, error }
  }
  const rows = data || []
  return {
    products: rows.map((row) => mapDbProduct(row, currentUserId)),
    hasMore: rows.length === limit,
    error: null,
  }
}

function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(',')
  const mimeMatch = header.match(/data:(.*?);base64/)
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg'
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mime })
}

export async function uploadProductImage(dataUrl, userId) {
  if (!dataUrl || !dataUrl.startsWith('data:')) return dataUrl || ''

  const blob = dataUrlToBlob(dataUrl)
  const unique = Math.random().toString(36).slice(2, 7)
  const filePath = `${userId}/${Date.now()}-${unique}.jpg`

  const { error: uploadError } = await supabase.storage
    .from('product-images')
    .upload(filePath, blob, {
      contentType: 'image/jpeg',
      cacheControl: '31536000',
      upsert: false,
    })

  if (uploadError) {
    throw new Error(uploadError.message || 'Image upload failed')
  }

  const { data } = supabase.storage
    .from('product-images')
    .getPublicUrl(filePath)

  return data?.publicUrl || ''
}

export async function createProduct(productInput, user, initialStatus = 'pending') {
  const rawImages =
    Array.isArray(productInput.images) && productInput.images.length > 0
      ? productInput.images
      : productInput.imageUrl
        ? [productInput.imageUrl]
        : []

  const uploadedImages = await Promise.all(
    rawImages.map((img) => uploadProductImage(img, user.id))
  )

  const basePayload = {
    user_id: user.id,
    title: productInput.title,
    price: Number(productInput.price),
    category: productInput.category,
    condition: productInput.condition,
    meetup_spot: productInput.meetupSpot,
    description: productInput.description,
    seller_name: productInput.sellerName,
    seller_dept: productInput.sellerDept,
    contact: productInput.contact,
    image_url: uploadedImages[0] || '',
    status: initialStatus,
  }

  let { data, error } = await supabase
    .from('products')
    .insert({ ...basePayload, images: uploadedImages })
    .select('*')
    .single()

  // Fallback if 08_multiple_photos.sql hasn't been run yet
  if (error) {
    const retry = await supabase
      .from('products')
      .insert(basePayload)
      .select('*')
      .single()
    data = retry.data
    error = retry.error
  }

  if (error) return { product: null, error }
  return { product: mapDbProduct(data, user.id), error: null }
}

export async function updateProduct(productId, productInput, user) {
  const rawImages =
    Array.isArray(productInput.images) && productInput.images.length > 0
      ? productInput.images
      : productInput.imageUrl
        ? [productInput.imageUrl]
        : []

  const uploadedImages = await Promise.all(
    rawImages.map((img) => uploadProductImage(img, user.id))
  )

  const basePayload = {
    title: productInput.title,
    price: Number(productInput.price),
    category: productInput.category,
    condition: productInput.condition,
    meetup_spot: productInput.meetupSpot,
    description: productInput.description,
    seller_name: productInput.sellerName,
    seller_dept: productInput.sellerDept,
    contact: productInput.contact,
    image_url: uploadedImages[0] || '',
  }

  let { data, error } = await supabase
    .from('products')
    .update({ ...basePayload, images: uploadedImages })
    .eq('id', productId)
    .select('*')
    .single()

  if (error) {
    const retry = await supabase
      .from('products')
      .update(basePayload)
      .eq('id', productId)
      .select('*')
      .single()
    data = retry.data
    error = retry.error
  }

  if (error) return { product: null, error }
  return { product: mapDbProduct(data, user.id), error: null }
}

export async function updateProductStatus(productId, status, currentUserId) {
  const rpcRes = await supabase.rpc('rpc_admin_review_product', {
    p_product_id: String(productId),
    p_status: status,
  })

  if (!rpcRes.error && rpcRes.data) {
    return { product: mapDbProduct(rpcRes.data, currentUserId), error: null }
  }

  const { data, error } = await supabase
    .from('products')
    .update({ status })
    .eq('id', productId)
    .select('*')
    .single()

  if (error) return { product: null, error }
  return { product: mapDbProduct(data, currentUserId), error: null }
}

export async function toggleProductSold(productId, isSold, currentUserId) {
  const rpcRes = await supabase.rpc('rpc_mark_product_sold', {
    p_product_id: String(productId),
    p_is_sold: isSold,
  })

  if (!rpcRes.error && rpcRes.data) {
    return { product: mapDbProduct(rpcRes.data, currentUserId), error: null }
  }

  const { data, error } = await supabase
    .from('products')
    .update({ is_sold: isSold })
    .eq('id', productId)
    .select('*')
    .single()

  if (error) return { product: null, error }
  return { product: mapDbProduct(data, currentUserId), error: null }
}

export async function fetchAnalyticsData(minListings = 0) {
  const [reportRes, hierarchyRes, spotsRes] = await Promise.all([
    supabase.rpc('fn_get_category_report', { p_min_listings: minListings }),
    supabase.from('v_category_analytics').select('*'),
    supabase.from('v_listing_insights').select('*'),
  ])

  return {
    categoryReport: reportRes.data || [],
    hierarchy: hierarchyRes.data || [],
    spotInsights: spotsRes.data || [],
    error: reportRes.error || hierarchyRes.error || spotsRes.error || null,
  }
}

function extractStoragePath(publicUrl) {
  const marker = '/storage/v1/object/public/product-images/'
  const idx = publicUrl?.indexOf(marker)
  if (idx === -1 || idx === undefined) return null
  return publicUrl.slice(idx + marker.length)
}

export async function deleteProduct(productId, imageUrls = []) {
  const { error } = await supabase.from('products').delete().eq('id', productId)
  if (!error && Array.isArray(imageUrls) && imageUrls.length > 0) {
    const paths = imageUrls.map(extractStoragePath).filter(Boolean)
    if (paths.length > 0) {
      await supabase.storage.from('product-images').remove(paths)
    }
  }
  return { error }
}

export async function fetchSavedProductIds(userId) {
  const { data, error } = await supabase
    .from('saved_items')
    .select('product_id')
    .eq('user_id', userId)

  if (error || !Array.isArray(data)) return []
  return data.map((row) => row.product_id)
}

export async function toggleSavedProduct(userId, productId, shouldSave) {
  if (shouldSave) {
    const { error } = await supabase
      .from('saved_items')
      .insert({ user_id: userId, product_id: productId })
    return { error }
  }
  const { error } = await supabase
    .from('saved_items')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId)
  return { error }
}

export async function fetchInquiries(userId) {
  const { data, error } = await supabase
    .from('inquiries')
    .select(
      'id, product_id, sender_id, recipient_id, sender_email, sender_name, message, created_at, products ( id, title, price, image_url, user_id, seller_name )'
    )
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order('created_at', { ascending: true })

  if (!error) return { messages: data || [], error: null }

  // Fallback if 07_realtime_chat.sql hasn't been run yet
  const fallback = await supabase
    .from('inquiries')
    .select(
      'id, product_id, sender_id, sender_email, message, created_at, products ( id, title, price, image_url, user_id, seller_name )'
    )
    .order('created_at', { ascending: true })

  return { messages: fallback.data || [], error: fallback.error }
}

export async function createInquiry(productId, user, recipientId, message) {
  const senderName =
    user.user_metadata?.full_name || user.email?.split('@')[0] || 'UMT Student'

  const { data, error } = await supabase
    .from('inquiries')
    .insert({
      product_id: productId,
      sender_id: user.id,
      recipient_id: recipientId || null,
      sender_email: user.email,
      sender_name: senderName,
      message,
    })
    .select(
      'id, product_id, sender_id, recipient_id, sender_email, sender_name, message, created_at, products ( id, title, price, image_url, user_id, seller_name )'
    )
    .single()

  return { messageRow: data || null, error }
}

export async function reportProduct(productId, user, reason) {
  const { error } = await supabase.from('reports').insert({
    product_id: productId,
    reporter_id: user.id,
    reason,
  })
  return { error }
}

export function subscribeToInquiries(userId, onNewMessage) {
  const channel = supabase
    .channel(`inquiries-realtime-${userId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'inquiries' },
      async (payload) => {
        const row = payload.new
        if (!row) return
        if (row.sender_id !== userId && row.recipient_id !== userId) return

        const { data } = await supabase
          .from('inquiries')
          .select(
            'id, product_id, sender_id, recipient_id, sender_email, sender_name, message, created_at, products ( id, title, price, image_url, user_id, seller_name )'
          )
          .eq('id', row.id)
          .single()

        onNewMessage(data || row)
      }
    )
    .subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}
