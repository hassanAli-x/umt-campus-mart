import { CategoryIcon } from './Icons'
import ProductCard from './ProductCard'

export default function HomeView({
  products,
  categories,
  savedIds,
  onToggleSave,
  onSelectProduct,
  onExploreMarketplace,
  onSelectCategory,
  onStartSelling,
}) {
  const featuredCategories = categories.filter((c) => c !== 'All').slice(0, 7)
  const freshRecommendations = products.slice(0, 8)
  const recentlyAdded = products.slice(0, 4)

  return (
    <>
      {/* A. Featured Categories */}
      <section className="section-block">
        <div className="section-header">
          <h2 className="section-title">Browse Categories</h2>
          <button
            type="button"
            className="text-link-btn"
            onClick={onExploreMarketplace}
          >
            View all
          </button>
        </div>

        <div className="featured-cats-grid">
          {featuredCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              className="featured-cat-card"
              onClick={() => onSelectCategory(cat)}
            >
              <div className="cat-icon-box">
                <CategoryIcon category={cat} size={20} />
              </div>
              <span>{cat}</span>
            </button>
          ))}
        </div>
      </section>

      {/* B. Fresh Recommendations */}
      <section className="section-block">
        <div className="section-header">
          <h2 className="section-title">Fresh Recommendations</h2>
          {products.length > 0 && (
            <button
              type="button"
              className="text-link-btn"
              onClick={onExploreMarketplace}
            >
              See more listings
            </button>
          )}
        </div>

        {freshRecommendations.length > 0 ? (
          <div className="product-grid">
            {freshRecommendations.map((product) => (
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
            <h3>No listings yet on UMT Campus Mart</h3>
            <p>Be the first UMT student to list an item for sale.</p>
            <button type="button" className="btn btn-coral" onClick={onStartSelling}>
              Post First Listing
            </button>
          </div>
        )}
      </section>

      {/* C. Recently Added */}
      {recentlyAdded.length > 0 && (
        <section className="section-block">
          <div className="section-header">
            <h2 className="section-title">Recently Added on UMT</h2>
          </div>

          <div className="product-grid">
            {recentlyAdded.map((product) => (
              <ProductCard
                key={`recent-${product.id}`}
                product={product}
                isSaved={savedIds.includes(product.id)}
                onToggleSave={onToggleSave}
                onSelect={onSelectProduct}
              />
            ))}
          </div>
        </section>
      )}

      {/* D. Start Selling Banner */}
      <section className="sell-banner">
        <div>
          <h3>Have unused books, gadgets, or hostel items?</h3>
          <p>Post your ad in 30 seconds and sell directly to fellow UMT students.</p>
        </div>
        <button type="button" className="btn btn-coral" onClick={onStartSelling}>
          Start Selling
        </button>
      </section>
    </>
  )
}
