import { useState } from 'react'
import { formatPrice } from '../data/mockData'
import { HeartIcon } from './Icons'

export default function ProductCard({ product, isSaved, onToggleSave, onSelect }) {
  const [imgFailed, setImgFailed] = useState(false)

  return (
    <article
      className={`product-card ${product.isSold ? 'is-sold' : ''}`}
      onClick={() => onSelect(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect(product)
        }
      }}
    >
      <div className="card-media">
        {product.imageUrl && !imgFailed ? (
          <img
            src={product.imageUrl}
            alt={product.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="card-fallback">
            <span className="card-fallback-tag">{product.category}</span>
            <span className="card-fallback-title">{product.title}</span>
          </div>
        )}

        {product.isSold && <span className="sold-badge">SOLD</span>}
        {!product.isSold && product.status === 'pending' && (
          <span className="status-badge status-pending">PENDING</span>
        )}
        {!product.isSold && product.status === 'rejected' && (
          <span className="status-badge status-rejected">REJECTED</span>
        )}

        {product.images?.length > 1 && (
          <span className="photo-count-badge">{product.images.length} photos</span>
        )}

        <button
          type="button"
          className={`fav-btn ${isSaved ? 'saved' : ''}`}
          aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          onClick={(e) => {
            e.stopPropagation()
            onToggleSave(product.id)
          }}
        >
          <HeartIcon size={16} filled={isSaved} />
        </button>
      </div>

      <div className="card-body">
        <div className="card-top-row">
          <span className="card-price">{formatPrice(product.price)}</span>
          <span className="condition-pill">{product.condition}</span>
        </div>

        <h3 className="card-title">{product.title}</h3>

        <div className="card-footer-meta">
          <span>{product.meetupSpot}</span>
          <span>{product.postedAt}</span>
        </div>
      </div>
    </article>
  )
}
