import { useEffect, useState } from 'react'
import { formatPrice } from '../data/mockData'
import { fetchAnalyticsData } from '../services/marketplaceApi'

export default function AnalyticsView({ user, onSignIn }) {
  const [minListings, setMinListings] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [data, setData] = useState({
    categoryReport: [],
    hierarchy: [],
    spotInsights: [],
  })

  useEffect(() => {
    if (!user) return undefined
    let active = true

    fetchAnalyticsData(minListings).then((res) => {
      if (!active) return
      if (res.error) {
        setError(res.error.message || 'Could not load SQL analytics views.')
      } else {
        setError('')
        setData({
          categoryReport: res.categoryReport,
          hierarchy: res.hierarchy,
          spotInsights: res.spotInsights,
        })
      }
      setLoading(false)
    })

    return () => {
      active = false
    }
  }, [user, minListings])

  if (!user) {
    return (
      <div className="empty-state">
        <h3>Sign in to view Campus Analytics</h3>
        <p>Live SQL reports and RPC analytics require an @umt.edu.pk account.</p>
        <button type="button" className="btn btn-coral" onClick={onSignIn}>
          Sign In
        </button>
      </div>
    )
  }

  return (
    <section className="section-block">
      <div className="section-header" style={{ flexWrap: 'wrap' }}>
        <div>
          <h2 className="section-title">Campus Analytics &amp; SQL Reports</h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
            Live data powered by PostgreSQL Views, CTEs, Joins, and PL/pgSQL RPCs (counts approved listings).
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-outline btn-sm ${minListings === 0 ? 'active' : ''}`}
            onClick={() => setMinListings(0)}
          >
            All Categories
          </button>
          <button
            type="button"
            className={`btn btn-outline btn-sm ${minListings === 1 ? 'active' : ''}`}
            onClick={() => setMinListings(1)}
          >
            With Listings Only (HAVING ≥ 1)
          </button>
        </div>
      </div>

      {error && (
        <div
          className="empty-state"
          style={{ marginBottom: '20px', textAlign: 'left', padding: '16px 20px' }}
        >
          <strong>SQL Views / RPCs not deployed yet:</strong> {error}
          <p style={{ margin: '6px 0 0' }}>
            Run <code>database/04_queries_views.sql</code> and{' '}
            <code>database/05_logic.sql</code> in Supabase SQL Editor.
          </p>
        </div>
      )}

      {loading ? (
        <div className="empty-state">
          <h3>Loading live SQL reports...</h3>
        </div>
      ) : (
        <div className="analytics-stack">
          {/* 1. Table-Valued + Scalar PL/pgSQL RPC */}
          <div className="analytics-card">
            <div className="analytics-card-head">
              <h3>Category Performance Report</h3>
              <span className="condition-pill">
                RPC: fn_get_category_report + fn_calculate_campus_savings
              </span>
            </div>

            <div className="table-scroll">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Parent (SELF JOIN)</th>
                    <th>Active</th>
                    <th>Sold</th>
                    <th>Avg Price</th>
                    <th>Wishlist Saves</th>
                    <th>Est. Student Savings</th>
                  </tr>
                </thead>
                <tbody>
                  {data.categoryReport.map((row) => (
                    <tr key={row.category_name}>
                      <td><strong>{row.category_name}</strong></td>
                      <td>{row.parent_category}</td>
                      <td>{row.active_count}</td>
                      <td>{row.sold_count}</td>
                      <td>{formatPrice(row.avg_price)}</td>
                      <td>{row.total_saves}</td>
                      <td style={{ color: 'var(--teal)', fontWeight: 700 }}>
                        {formatPrice(row.est_student_savings)}
                      </td>
                    </tr>
                  ))}
                  {data.categoryReport.length === 0 && (
                    <tr>
                      <td colSpan="7" style={{ textAlign: 'center', color: 'var(--text-light)' }}>
                        No rows match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. FULL OUTER JOIN + EXISTS View */}
          <div className="analytics-card">
            <div className="analytics-card-head">
              <h3>UMT Meetup Spot Activity</h3>
              <span className="condition-pill">
                VIEW: v_listing_insights (FULL OUTER JOIN + EXISTS)
              </span>
            </div>

            <div className="table-scroll">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Meetup Spot</th>
                    <th>Active Listings</th>
                    <th>Wishlisted (EXISTS)</th>
                    <th>Chat Inquiries</th>
                  </tr>
                </thead>
                <tbody>
                  {data.spotInsights.map((row) => (
                    <tr key={row.meetup_spot}>
                      <td><strong>{row.meetup_spot}</strong></td>
                      <td>{row.active_listings}</td>
                      <td>{row.wishlisted_listings}</td>
                      <td>{row.inquiry_count}</td>
                    </tr>
                  ))}
                  {data.spotInsights.length === 0 && (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-light)' }}>
                        No spot activity recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3. Recursive CTE View */}
          <div className="analytics-card">
            <div className="analytics-card-head">
              <h3>Category Hierarchy Tree</h3>
              <span className="condition-pill">
                VIEW: v_category_analytics (WITH RECURSIVE)
              </span>
            </div>

            <div className="table-scroll">
              <table className="analytics-table">
                <thead>
                  <tr>
                    <th>Path</th>
                    <th>Parent</th>
                    <th>Depth</th>
                    <th>Active Listings</th>
                  </tr>
                </thead>
                <tbody>
                  {data.hierarchy.map((row) => (
                    <tr key={row.id || row.category_name}>
                      <td><strong>{row.full_path}</strong></td>
                      <td>{row.parent_name}</td>
                      <td>{row.depth}</td>
                      <td>{row.active_listings}</td>
                    </tr>
                  ))}
                  {data.hierarchy.length === 0 && (
                    <tr>
                      <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-light)' }}>
                        No categories found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
