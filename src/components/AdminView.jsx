import { useState } from 'react'
import { formatPrice } from '../data/mockData'

export default function AdminView({
  products,
  onApprove,
  onReject,
  onDelete,
  onSelectProduct,
}) {
  const [tab, setTab] = useState('pending') // 'pending' | 'approved' | 'rejected'

  const pendingList = products.filter((p) => p.status === 'pending')
  const approvedList = products.filter((p) => p.status === 'approved')
  const rejectedList = products.filter((p) => p.status === 'rejected')

  const list =
    tab === 'pending'
      ? pendingList
      : tab === 'approved'
        ? approvedList
        : rejectedList

  return (
    <section className="section-block">
      <div className="section-header" style={{ flexWrap: 'wrap' }}>
        <div>
          <h2 className="section-title">Admin Approval Panel</h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            Review student listings before they go live on UMT Campus Mart.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-outline btn-sm ${tab === 'pending' ? 'active' : ''}`}
            onClick={() => setTab('pending')}
          >
            Pending ({pendingList.length})
          </button>
          <button
            type="button"
            className={`btn btn-outline btn-sm ${tab === 'approved' ? 'active' : ''}`}
            onClick={() => setTab('approved')}
          >
            Approved ({approvedList.length})
          </button>
          <button
            type="button"
            className={`btn btn-outline btn-sm ${tab === 'rejected' ? 'active' : ''}`}
            onClick={() => setTab('rejected')}
          >
            Rejected ({rejectedList.length})
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="empty-state">
          <h3>No {tab} listings</h3>
          <p>
            {tab === 'pending'
              ? 'All student submissions have been reviewed.'
              : `No ${tab} listings right now.`}
          </p>
        </div>
      ) : (
        <div className="admin-list">
          {list.map((product) => (
            <div key={product.id} className="admin-card">
              <div
                className="admin-thumb"
                onClick={() => onSelectProduct(product)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    onSelectProduct(product)
                  }
                }}
              >
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.title} />
                ) : (
                  <span>No photo</span>
                )}
              </div>

              <div className="admin-info">
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <strong
                    style={{ fontSize: '16px', color: 'var(--teal)', cursor: 'pointer' }}
                    onClick={() => onSelectProduct(product)}
                  >
                    {product.title}
                  </strong>
                  <span className="condition-pill">{formatPrice(product.price)}</span>
                  <span className="condition-pill">{product.category}</span>
                  <span className="condition-pill">{product.condition}</span>
                </div>

                <p style={{ margin: '6px 0', fontSize: '13px', color: 'var(--text-muted)' }}>
                  {product.description}
                </p>

                <div style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                  Seller: <strong>{product.sellerName}</strong> ({product.sellerDept}) ·{' '}
                  {product.contact} · Spot: {product.meetupSpot} · {product.postedAt}
                </div>
              </div>

              <div className="admin-actions">
                {product.status !== 'approved' && (
                  <button
                    type="button"
                    className="btn btn-teal btn-sm"
                    onClick={() => onApprove(product)}
                  >
                    Approve
                  </button>
                )}
                {product.status !== 'rejected' && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ color: 'var(--coral)', borderColor: 'var(--coral)' }}
                    onClick={() => onReject(product)}
                  >
                    Reject
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onDelete(product.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
