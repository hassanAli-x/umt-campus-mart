import { useState } from 'react'
import { formatPrice } from '../data/mockData'
import { HeartIcon, MapPinIcon, MessageIcon } from './Icons'

export default function ProductDetailModal({
  product,
  isSaved,
  onToggleSave,
  onDeleteMine,
  onSendInquiry,
  onClose,
}) {
  const [showContact, setShowContact] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)
  const [offerMessage, setOfferMessage] = useState(
    `Hi ${product.sellerName.split(' ')[0]}, is "${product.title}" still available on UMT campus?`
  )

  function handleSend(e) {
    e.preventDefault()
    if (!offerMessage.trim()) return
    onSendInquiry(product, offerMessage.trim())
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{product.category}</h3>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="modal-body">
          <div className="detail-layout">
            <div className="detail-media">
              {product.imageUrl && !imgFailed ? (
                <img
                  src={product.imageUrl}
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

            <div>
              <span className="card-condition">{product.condition}</span>
              <h2 style={{ margin: '6px 0 4px', fontSize: '20px' }}>{product.title}</h2>
              <div className="detail-price">{formatPrice(product.price)}</div>
              <p className="detail-desc">{product.description}</p>

              <div className="detail-info-list">
                <div className="detail-info-row">
                  <span>Meetup Spot</span>
                  <strong>
                    <MapPinIcon size={13} /> {product.meetupSpot}
                  </strong>
                </div>
                <div className="detail-info-row">
                  <span>Seller</span>
                  <strong>
                    {product.sellerName} ({product.sellerDept})
                  </strong>
                </div>
                <div className="detail-info-row">
                  <span>Posted</span>
                  <strong>{product.postedAt}</strong>
                </div>
              </div>

              {showContact ? (
                <div className="contact-box">
                  <div style={{ fontWeight: 700, marginBottom: '4px' }}>
                    Seller Contact
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--brand)' }}>
                    {product.contact}
                  </div>
                  <form onSubmit={handleSend} style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
                    <input
                      className="form-input"
                      style={{ flex: 1, padding: '8px 10px', fontSize: '13px' }}
                      value={offerMessage}
                      onChange={(e) => setOfferMessage(e.target.value)}
                    />
                    <button type="submit" className="btn btn-accent">
                      Send
                    </button>
                  </form>
                </div>
              ) : (
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    onClick={() => setShowContact(true)}
                  >
                    <MessageIcon size={16} />
                    Contact Seller
                  </button>
                  <button
                    type="button"
                    className={`btn btn-secondary ${isSaved ? 'active' : ''}`}
                    onClick={() => onToggleSave(product.id)}
                  >
                    <HeartIcon size={16} filled={isSaved} />
                    {isSaved ? 'Saved' : 'Save'}
                  </button>
                </div>
              )}

              {product.isMine && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{
                    width: '100%',
                    marginTop: '10px',
                    color: 'var(--danger)',
                    borderColor: 'rgba(248, 113, 113, 0.35)',
                  }}
                  onClick={() => onDeleteMine(product.id)}
                >
                  Mark as Sold / Remove Listing
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
