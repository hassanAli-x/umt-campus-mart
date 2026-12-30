import { useState } from 'react'
import { supabase } from '../supabaseClient'
import ProductCard from './ProductCard'

function getInitials(name = 'UMT') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}

export default function ProfileView({
  user,
  isAdmin = false,
  pendingCount = 0,
  onOpenAdmin,
  onOpenReports,
  myActiveProducts,
  mySoldProducts,
  savedIds,
  onToggleSave,
  onSelectProduct,
  onStartSelling,
  onSignIn,
  onSignOut,
  onProfileUpdated,
}) {
  const fullName =
    user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'UMT Student'
  const department = user?.user_metadata?.department || 'UMT Lahore'
  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      })
    : '2026'

  const [editing, setEditing] = useState(false)
  const [nameInput, setNameInput] = useState(fullName)
  const [deptInput, setDeptInput] = useState(department)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  async function handleSaveProfile(e) {
    e.preventDefault()
    if (!user) return
    setSaving(true)
    setSaveError('')
    const { data, error } = await supabase.auth.updateUser({
      data: {
        full_name: nameInput.trim() || fullName,
        department: deptInput.trim() || 'UMT Student',
      },
    })
    setSaving(false)
    if (error) {
      setSaveError(error.message || 'Could not update profile.')
      return
    }
    if (data?.user) {
      onProfileUpdated(data.user)
      setEditing(false)
    }
  }

  if (!user) {
    return (
      <div className="empty-state">
        <h3>Sign in to view your student profile</h3>
        <p>Manage your active listings, track sold items, and edit your UMT info.</p>
        <button type="button" className="btn btn-coral" onClick={onSignIn}>
          Sign In / Register
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="profile-card">
        <div className="profile-identity">
          <div className="avatar-circle avatar-lg">{getInitials(fullName)}</div>
          <div>
            <h2 style={{ margin: '0 0 2px', fontSize: '20px', color: 'var(--teal)' }}>
              {fullName}
            </h2>
            <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              University of Management and Technology (UMT) · {department}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-light)', marginTop: '2px' }}>
              Member since {memberSince} · {user.email}
            </div>
          </div>
        </div>

        <div className="profile-stats">
          <div className="profile-stat">
            <strong>{myActiveProducts.length}</strong>
            <span>Active Ads</span>
          </div>
          <div className="profile-stat">
            <strong>{mySoldProducts.length}</strong>
            <span>Sold</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {isAdmin && (
            <button
              type="button"
              className="btn btn-coral btn-sm"
              onClick={onOpenAdmin}
            >
              Admin Panel ({pendingCount} Pending)
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onOpenReports}
          >
            Reports
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              setNameInput(fullName)
              setDeptInput(department)
              setSaveError('')
              setEditing((v) => !v)
            }}
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onSignOut}
          >
            Sign Out
          </button>
        </div>
      </div>

      {editing && (
        <form
          className="results-toolbar"
          onSubmit={handleSaveProfile}
          style={{ marginBottom: '24px' }}
        >
          {saveError && (
            <div style={{ width: '100%', color: 'var(--coral)', fontSize: '13px', fontWeight: 600 }}>
              {saveError}
            </div>
          )}
          <div style={{ display: 'flex', gap: '10px', flex: 1, flexWrap: 'wrap' }}>
            <input
              className="form-input"
              style={{ flex: 1, minWidth: '180px' }}
              placeholder="Full Name"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
            />
            <input
              className="form-input"
              style={{ flex: 1, minWidth: '180px' }}
              placeholder="Department & Semester"
              value={deptInput}
              onChange={(e) => setDeptInput(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-coral btn-sm" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      <section className="section-block">
        <div className="section-header">
          <h2 className="section-title">My Active Listings ({myActiveProducts.length})</h2>
          <button type="button" className="btn btn-coral btn-sm" onClick={onStartSelling}>
            + Post New Ad
          </button>
        </div>

        {myActiveProducts.length > 0 ? (
          <div className="product-grid">
            {myActiveProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isSaved={savedIds.includes(product.id)}
                onToggleSave={onToggleSave}
                onSelect={onSelectProduct}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>You haven&apos;t posted any active ads yet</h3>
            <p>List your first item and reach students across UMT campus.</p>
            <button type="button" className="btn btn-coral" onClick={onStartSelling}>
              Start Selling
            </button>
          </div>
        )}
      </section>

      {mySoldProducts.length > 0 && (
        <section className="section-block">
          <div className="section-header">
            <h2 className="section-title">Sold Products ({mySoldProducts.length})</h2>
          </div>

          <div className="product-grid">
            {mySoldProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isSaved={savedIds.includes(product.id)}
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
