import { useState } from 'react'
import { CONDITIONS, UMT_MEETUP_SPOTS } from '../data/mockData'
import ProductCard from './ProductCard'

export default function MarketplaceView({
  categories,
  filteredProducts,
  searchQuery,
  selectedCategory,
  onCategoryChange,
  minPrice,
  onMinPriceChange,
  maxPrice,
  onMaxPriceChange,
  selectedCondition,
  onConditionChange,
  selectedSpot,
  onSpotChange,
  sortBy,
  onSortChange,
  activeTab,
  onTabChange,
  savedIds,
  onToggleSave,
  onSelectProduct,
  onResetFilters,
  loading,
  user = null,
  onSignIn,
  hasMore,
  loadingMore,
  onLoadMore,
}) {
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)

  return (
    <div className="marketplace-layout">
      <aside
        className={`filter-sidebar ${mobileFiltersOpen ? 'mobile-open' : ''}`}
        aria-label="Filters"
      >
        <div className="filter-header">
          <h3>Filters</h3>
          {mobileFiltersOpen ? (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Done
            </button>
          ) : (
            <button
              type="button"
              className="text-link-btn"
              onClick={onResetFilters}
            >
              Clear all
            </button>
          )}
        </div>

        <div className="filter-group">
          <span className="filter-label">Categories</span>
          <div className="filter-cat-list">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-cat-btn ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => {
                  onCategoryChange(cat)
                  setMobileFiltersOpen(false)
                }}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-group">
          <span className="filter-label">Price Range (Rs.)</span>
          <div className="price-range-row">
            <input
              type="number"
              min="0"
              className="form-input"
              placeholder="Min"
              value={minPrice}
              onWheel={(e) => e.currentTarget.blur()}
              onChange={(e) => onMinPriceChange(e.target.value)}
            />
            <input
              type="number"
              min="0"
              className="form-input"
              placeholder="Max"
              value={maxPrice}
              onWheel={(e) => e.currentTarget.blur()}
              onChange={(e) => onMaxPriceChange(e.target.value)}
            />
          </div>
        </div>

        <div className="filter-group">
          <label htmlFor="mp-condition" className="filter-label">
            Condition
          </label>
          <select
            id="mp-condition"
            className="select-input"
            value={selectedCondition}
            onChange={(e) => onConditionChange(e.target.value)}
          >
            <option value="All">All Conditions</option>
            {CONDITIONS.map((cond) => (
              <option key={cond} value={cond}>
                {cond}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="mp-spot" className="filter-label">
            Campus Meetup Spot
          </label>
          <select
            id="mp-spot"
            className="select-input"
            value={selectedSpot}
            onChange={(e) => onSpotChange(e.target.value)}
          >
            <option value="All">All UMT Spots</option>
            {UMT_MEETUP_SPOTS.map((spot) => (
              <option key={spot} value={spot}>
                {spot}
              </option>
            ))}
          </select>
        </div>

        {mobileFiltersOpen && (
          <button
            type="button"
            className="btn btn-coral"
            style={{ width: '100%' }}
            onClick={() => setMobileFiltersOpen(false)}
          >
            Show {filteredProducts.length} Results
          </button>
        )}
      </aside>

      <div>
        <div className="results-toolbar">
          <div className="results-summary">
            {loading
              ? 'Loading listings...'
              : `${filteredProducts.length} ${
                  filteredProducts.length === 1 ? 'ad' : 'ads'
                } ${searchQuery ? `for "${searchQuery}"` : 'in UMT Lahore'}`}
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm mobile-filter-btn"
              onClick={() => setMobileFiltersOpen(true)}
            >
              Filters
            </button>

            <button
              type="button"
              className={`btn btn-outline btn-sm ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => onTabChange('all')}
            >
              All Ads
            </button>
            <button
              type="button"
              className={`btn btn-outline btn-sm ${activeTab === 'saved' ? 'active' : ''}`}
              onClick={() => onTabChange('saved')}
            >
              Wishlist ({savedIds.length})
            </button>

            <select
              aria-label="Sort listings"
              className="select-input"
              style={{ width: 'auto' }}
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
            >
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {filteredProducts.length > 0 ? (
          <>
            <div className="product-grid">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isSaved={savedIds.includes(product.id)}
                  onToggleSave={onToggleSave}
                  onSelect={onSelectProduct}
                />
              ))}
            </div>

            {hasMore && (
              <div style={{ textAlign: 'center', marginTop: '24px' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={loadingMore}
                  onClick={onLoadMore}
                >
                  {loadingMore ? 'Loading...' : 'Load More Listings'}
                </button>
              </div>
            )}
          </>
        ) : !user && !loading ? (
          <div className="empty-state">
            <h3>Sign in with your UMT email to browse ads</h3>
            <p>
              Campus Mart is exclusive to UMT students (@umt.edu.pk) to keep seller
              contact details safe.
            </p>
            <button type="button" className="btn btn-coral" onClick={onSignIn}>
              Sign In / Create Account
            </button>
          </div>
        ) : (
          <div className="empty-state">
            <h3>No ads found</h3>
            <p>Try clearing your filters or searching with different keywords.</p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={onResetFilters}
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
