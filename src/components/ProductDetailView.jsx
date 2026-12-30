import { useState } from 'react'
import { formatPrice } from '../data/mockData'
import { HeartIcon, MapPinIcon, MessageIcon } from './Icons'
import ProductCard from './ProductCard'

function getInitials(name = 'UMT') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

function getWhatsAppUrl(contact = '', title = '') {
  const digits = contact.replace(/[^\d+]/g, '')
  let normalized = ''
  if (digits.startsWith('+92')) normalized = digits.slice(1)
  else if (digits.startsWith('92')) normalized = digits
  else if (digits.startsWith('03') && digits.length >= 11) {
    normalized = `92${digits.slice(1)}`
  }
  if (!normalized || normalized.length < 11) return null
  const text = encodeURIComponent(
    `Assalam-o-Alaikum, I saw your "${title}" on UMT Campus Mart. Is it still available?`
  )
  return `https://wa.me/${normalized}?text=${text}`
}

export default function ProductDetailView({
  product,
  relatedProducts,
  savedIds,
  onToggleSave,
  onEditMine,
  onToggleSold,
  onDeleteMine,
  onSendInquiry,
  onShare,
  onCopyContact,
  onReport,
  onSelectProduct,
  onBack,
}) {
  const images =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : product.imageUrl
        ? [product.imageUrl]
        : []

  const [activeImgIdx, setActiveImgIdx] = useState(0)
  const [imgFailed, setImgFailed] = useState(false)
  const [showContact, setShowContact] = useState(false)
  const [showChat, setShowChat] = useState(false)
  const [showReport, setShowReport] = useState(false)
  const [reportReason, setReportReason] = useState('Spam or fake listing')
  const [chatText, setChatText] = useState(
    `Hi ${(product.sellerName || 'Seller').split(' ')[0]}, is "${product.title || 'this item'}" still available?`
  )

  const isSaved = savedIds.includes(product.id)
  const whatsAppUrl = getWhatsAppUrl(product.contact, product.title)

  function handleSendChat(e) {
    e.preventDefault()
    if (!chatText.trim()) return
    onSendInquiry(product, chatText.trim())
    setShowChat(false)
  }

  function handleReportSubmit(e) {
    e.preventDefault()
    onReport(product, reportReason)
    setShowReport(false)
  }

  return (
    <div>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          marginBottom: '16px',
        }}
      >
        <button
          type="button"
          className="back-btn"
          style={{ marginBottom: 0 }}
          onClick={onBack}
        >
          ← Back to listings
        </button>

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onShare(product)}
        >
          Share Link
        </button>
      </div>

      <div className="detail-grid">
        {/* Left: Image Gallery */}
        <div className="detail-gallery-card">
          <div className="detail-main-img">
            {images[activeImgIdx] && !imgFailed ? (
              <img
                src={images[activeImgIdx]}
                alt={product.title}
                onError={() => setImgFailed(true)}
              />
            ) : (
              <div className="card-fallback">
                <span className="card-fallback-tag">{product.category}</span>
                <span className="card-fallback-title">{product.title}</span>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="detail-thumbs">
              {images.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  className={`detail-thumb-btn ${idx === activeImgIdx ? 'active' : ''}`}
                  onClick={() => {
                    setActiveImgIdx(idx)
                    setImgFailed(false)
                  }}
                >
                  <img src={src} alt={`${product.title} ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Info & Seller Actions */}
        <div className="detail-panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
            <div className="detail-price" style={{ margin: 0 }}>
              {formatPrice(product.price)}
            </div>
            {product.isSold && (
              <span
                style={{
                  padding: '3px 9px',
                  borderRadius: '4px',
                  background: 'var(--coral)',
                  color: '#fff',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                SOLD
              </span>
            )}
            {!product.isSold && product.status === 'pending' && (
              <span
                style={{
                  padding: '3px 9px',
                  borderRadius: '4px',
                  background: 'var(--brown)',
                  color: '#fff',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                PENDING APPROVAL
              </span>
            )}
            {!product.isSold && product.status === 'rejected' && (
              <span
                style={{
                  padding: '3px 9px',
                  borderRadius: '4px',
                  background: 'var(--coral)',
                  color: '#fff',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                REJECTED
              </span>
            )}
          </div>
          <h1 className="detail-title">{product.title}</h1>

          <div className="detail-badges">
            <span className="condition-pill">{product.condition}</span>
            <span className="condition-pill">{product.category}</span>
            <span className="condition-pill">
              <MapPinIcon size={12} /> {product.meetupSpot}
            </span>
          </div>

          <p className="detail-desc">{product.description}</p>

          <div className="seller-box">
            <div className="avatar-circle">{getInitials(product.sellerName)}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--teal)' }}>
                {product.sellerName}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                UMT Lahore · {product.sellerDept} · Posted {product.postedAt}
              </div>
            </div>
          </div>

          {product.isSold ? (
            <div
              className="chat-box"
              style={{ textAlign: 'center', fontWeight: 600, color: 'var(--brown)' }}
            >
              This item has been marked as sold.
            </div>
          ) : !product.isMine ? (
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-coral"
                style={{ flex: 1 }}
                onClick={() => setShowContact((v) => !v)}
              >
                {showContact ? 'Hide Contact' : 'Contact Seller'}
              </button>

              <button
                type="button"
                className="btn btn-teal"
                style={{ flex: 1 }}
                onClick={() => setShowChat((v) => !v)}
              >
                <MessageIcon size={16} />
                Chat
              </button>

              <button
                type="button"
                className={`btn btn-outline ${isSaved ? 'active' : ''}`}
                onClick={() => onToggleSave(product.id)}
                aria-label="Save listing"
              >
                <HeartIcon size={16} filled={isSaved} />
                {isSaved ? 'Saved' : 'Save'}
              </button>
            </div>
          ) : null}

          {showContact && !product.isSold && (
            <div className="chat-box">
              <div style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                Seller Phone / Email
              </div>
              <div
                style={{
                  fontSize: '16px',
                  fontWeight: 700,
                  color: 'var(--teal)',
                  marginBottom: '10px',
                }}
              >
                {product.contact}
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onCopyContact(product.contact)}
                >
                  Copy Contact
                </button>
                {whatsAppUrl && (
                  <a
                    href={whatsAppUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-teal btn-sm"
                    style={{ textDecoration: 'none' }}
                  >
                    Chat on WhatsApp
                  </a>
                )}
              </div>
            </div>
          )}

          {showChat && !product.isSold && (
            <form className="chat-box" onSubmit={handleSendChat}>
              <label
                htmlFor="detail-chat-input"
                style={{
                  display: 'block',
                  fontSize: '12px',
                  fontWeight: 600,
                  marginBottom: '6px',
                  color: 'var(--teal)',
                }}
              >
                Send a message to {product.sellerName}
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  id="detail-chat-input"
                  className="form-input"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                />
                <button type="submit" className="btn btn-coral btn-sm">
                  Send
                </button>
              </div>
            </form>
          )}

          {product.isMine ? (
            <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => onEditMine(product)}
              >
                Edit
              </button>
              <button
                type="button"
                className="btn btn-teal"
                style={{ flex: 1 }}
                onClick={() => onToggleSold(product)}
              >
                {product.isSold ? 'Relist as Available' : 'Mark as Sold'}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                style={{
                  color: 'var(--coral)',
                  borderColor: 'var(--coral)',
                }}
                onClick={() => onDeleteMine(product.id)}
              >
                Delete
              </button>
            </div>
          ) : (
            <div style={{ marginTop: '14px' }}>
              <button
                type="button"
                className="text-link-btn"
                style={{ color: 'var(--text-light)', fontSize: '12px' }}
                onClick={() => setShowReport((v) => !v)}
              >
                {showReport ? 'Cancel report' : 'Report this listing'}
              </button>

              {showReport && (
                <form className="chat-box" onSubmit={handleReportSubmit}>
                  <label
                    htmlFor="report-reason"
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 600,
                      marginBottom: '6px',
                      color: 'var(--teal)',
                    }}
                  >
                    Reason for reporting
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <select
                      id="report-reason"
                      className="select-input"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                    >
                      <option value="Spam or fake listing">Spam or fake listing</option>
                      <option value="Inappropriate item">Inappropriate item</option>
                      <option value="Scam / suspicious pricing">Scam / suspicious pricing</option>
                      <option value="Already sold">Already sold</option>
                    </select>
                    <button type="submit" className="btn btn-coral btn-sm">
                      Submit
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          <div
            style={{
              marginTop: '16px',
              padding: '10px 12px',
              background: 'var(--cream)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '12px',
              color: 'var(--brown)',
            }}
          >
            <strong>Campus Safety Tip:</strong> Meet in public UMT spots like UMT Library or
            Main Building Cafe Shop, and inspect the item before paying.
          </div>
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <section className="section-block">
          <div className="section-header">
            <h2 className="section-title">Related Listings</h2>
          </div>

          <div className="product-grid">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                isSaved={savedIds.includes(item.id)}
                onToggleSave={onToggleSave}
                onSelect={onSelectProduct}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
