import { useEffect, useMemo, useRef, useState } from 'react'
import { formatPrice } from '../data/mockData'
import { formatRelativeTime } from '../services/marketplaceApi'

export default function MessagesView({
  messages,
  user,
  onSendReply,
  onSignIn,
  onBrowseMarketplace,
}) {
  const [selectedThreadKey, setSelectedThreadKey] = useState(null)
  const [replyText, setReplyText] = useState('')
  const [sending, setSending] = useState(false)
  const scrollRef = useRef(null)

  const threads = useMemo(() => {
    const map = new Map()

    messages.forEach((msg) => {
      const productId = msg.product_id || msg.productId || 'demo'
      const product = msg.products || {}
      const productOwnerId = product.user_id || msg.recipient_id || ''

      const isMine = user ? msg.sender_id === user.id : true
      const otherUserId = isMine
        ? msg.recipient_id || productOwnerId || 'seller'
        : msg.sender_id

      const key = `${productId}::${otherUserId}`

      const otherName = isMine
        ? product.seller_name || msg.sellerName || 'Seller'
        : msg.sender_name || msg.sender_email?.split('@')[0] || 'Buyer'

      if (!map.has(key)) {
        map.set(key, {
          key,
          productId,
          productTitle: product.title || msg.productTitle || 'Campus Mart Listing',
          productPrice: product.price,
          productImage: product.image_url || '',
          otherUserId,
          otherName,
          messages: [],
        })
      }

      map.get(key).messages.push({
        id: msg.id,
        text: msg.message,
        isMine,
        createdAt: msg.created_at,
        timeLabel: msg.timeLabel || formatRelativeTime(msg.created_at),
      })
    })

    return Array.from(map.values()).reverse()
  }, [messages, user])

  const activeThread = useMemo(() => {
    if (!selectedThreadKey) return threads[0] || null
    return threads.find((t) => t.key === selectedThreadKey) || threads[0] || null
  }, [threads, selectedThreadKey])

  useEffect(() => {
    const el = scrollRef.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }, [activeThread?.key, activeThread?.messages.length])

  async function handleSend(e) {
    e.preventDefault()
    if (!replyText.trim() || !activeThread || sending) return
    setSending(true)
    try {
      await onSendReply(activeThread, replyText.trim())
      setReplyText('')
    } finally {
      setSending(false)
    }
  }

  return (
    <section className="section-block">
      <div className="section-header">
        <h2 className="section-title">Messages</h2>
        <button
          type="button"
          className="text-link-btn"
          onClick={onBrowseMarketplace}
        >
          Browse listings
        </button>
      </div>

      {!user && messages.length === 0 ? (
        <div className="empty-state">
          <h3>Sign in with your UMT email to chat</h3>
          <p>
            Message sellers and receive real-time replies on your @umt.edu.pk account.
          </p>
          <button type="button" className="btn btn-coral" onClick={onSignIn}>
            Sign In
          </button>
        </div>
      ) : threads.length === 0 ? (
        <div className="empty-state">
          <h3>No conversations yet</h3>
          <p>
            Open any listing and click Chat to start a real-time conversation.
          </p>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onBrowseMarketplace}
          >
            Explore Marketplace
          </button>
        </div>
      ) : (
        <div className="chat-shell">
          <aside
            className={`chat-sidebar ${selectedThreadKey ? 'hidden-mobile' : ''}`}
          >
            <div className="chat-sidebar-head">
              Conversations ({threads.length})
            </div>

            {threads.map((thread) => {
              const lastMsg = thread.messages[thread.messages.length - 1]
              const isSelected = activeThread?.key === thread.key
              return (
                <button
                  key={thread.key}
                  type="button"
                  className={`chat-thread-btn ${isSelected ? 'active' : ''}`}
                  onClick={() => setSelectedThreadKey(thread.key)}
                >
                  <div className="chat-thread-thumb">
                    {thread.productImage ? (
                      <img src={thread.productImage} alt={thread.productTitle} />
                    ) : (
                      thread.otherName.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <div className="chat-thread-info">
                    <div className="chat-thread-title">{thread.otherName}</div>
                    <div className="chat-thread-sub">{thread.productTitle}</div>
                    <div className="chat-thread-sub">
                      {lastMsg?.text}
                    </div>
                  </div>
                </button>
              )
            })}
          </aside>

          {activeThread && (
            <div
              className={`chat-pane ${!selectedThreadKey ? 'hidden-mobile' : ''}`}
            >
              <div className="chat-pane-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm chat-mobile-back"
                    onClick={() => setSelectedThreadKey(null)}
                  >
                    ←
                  </button>
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        fontSize: '14px',
                        color: 'var(--teal)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {activeThread.otherName}
                    </div>
                    <div
                      style={{
                        fontSize: '12px',
                        color: 'var(--text-light)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {activeThread.productTitle}
                      {activeThread.productPrice
                        ? ` · ${formatPrice(activeThread.productPrice)}`
                        : ''}
                    </div>
                  </div>
                </div>
                <span className="condition-pill">Live</span>
              </div>

              <div ref={scrollRef} className="chat-messages-scroll">
                {activeThread.messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`chat-bubble-row ${msg.isMine ? 'mine' : 'theirs'}`}
                  >
                    <div className="chat-bubble">{msg.text}</div>
                    <span className="chat-bubble-time">{msg.timeLabel}</span>
                  </div>
                ))}
              </div>

              <form className="chat-compose" onSubmit={handleSend}>
                <input
                  className="form-input"
                  placeholder="Type a message..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn btn-coral btn-sm"
                  disabled={sending || !replyText.trim()}
                >
                  {sending ? '...' : 'Send'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
