import { useEffect, useRef, useState } from 'react'
import { CONDITIONS, UMT_MEETUP_SPOTS } from '../data/mockData'

const MAX_PHOTOS = 4

function readAndCompressImage(file, maxWidth = 720, quality = 0.75) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', quality))
      }
      img.onerror = () => reject(new Error('Could not load image'))
      img.src = reader.result
    }
    reader.onerror = () => reject(new Error('Could not read file'))
    reader.readAsDataURL(file)
  })
}

export default function SellModal({
  categories,
  user,
  initialProduct = null,
  onClose,
  onCreate,
}) {
  const selectableCategories = categories.filter((c) => c !== 'All')
  const fileInputRef = useRef(null)
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const modalCardRef = useRef(null)

  const initialImages = initialProduct
    ? Array.isArray(initialProduct.images) && initialProduct.images.length > 0
      ? initialProduct.images
      : initialProduct.imageUrl
        ? [initialProduct.imageUrl]
        : []
    : []

  const [form, setForm] = useState({
    title: initialProduct?.title || '',
    price: initialProduct?.price ? String(initialProduct.price) : '',
    category: initialProduct?.category || selectableCategories[0] || 'Electronics',
    condition: initialProduct?.condition || CONDITIONS[0],
    meetupSpot: initialProduct?.meetupSpot || UMT_MEETUP_SPOTS[0],
    sellerName: initialProduct?.sellerName || user?.user_metadata?.full_name || '',
    sellerDept: initialProduct?.sellerDept || user?.user_metadata?.department || '',
    contact: initialProduct?.contact || user?.email || '',
    images: initialImages,
    description: initialProduct?.description || '',
  })

  const [isDragging, setIsDragging] = useState(false)
  const [isCameraOpen, setIsCameraOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    setIsCameraOpen(false)
  }

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  useEffect(() => {
    if (isCameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [isCameraOpen])

  async function openCamera() {
    setError('')
    if (form.images.length >= MAX_PHOTOS) {
      setError(`You can add up to ${MAX_PHOTOS} photos.`)
      return
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Camera is not supported in this browser. Please upload photos instead.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      streamRef.current = stream
      setIsCameraOpen(true)
    } catch {
      setError('Could not access camera. Please allow camera permission or upload photos.')
    }
  }

  function capturePhoto() {
    const video = videoRef.current
    if (!video || !video.videoWidth) return

    const maxWidth = 720
    const scale = Math.min(1, maxWidth / video.videoWidth)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    const dataUrl = canvas.toDataURL('image/jpeg', 0.75)
    setForm((prev) => ({
      ...prev,
      images: [...prev.images, dataUrl].slice(0, MAX_PHOTOS),
    }))
    stopCamera()
  }

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleImageFiles(fileList) {
    const files = Array.from(fileList || [])
    if (files.length === 0) return

    const remainingSlots = MAX_PHOTOS - form.images.length
    if (remainingSlots <= 0) {
      setError(`Maximum ${MAX_PHOTOS} photos allowed per listing.`)
      return
    }

    const validFiles = files
      .filter((file) => file.type.startsWith('image/'))
      .slice(0, remainingSlots)

    if (validFiles.length === 0) {
      setError('Please select valid image files (JPG, PNG, WebP).')
      return
    }

    try {
      setError('')
      const compressed = await Promise.all(
        validFiles.map((file) => readAndCompressImage(file))
      )
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...compressed].slice(0, MAX_PHOTOS),
      }))
    } catch {
      setError('Failed to process one of the selected images.')
    }
  }

  function removePhoto(indexToRemove) {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== indexToRemove),
    }))
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function handleDrop(e) {
    e.preventDefault()
    setIsDragging(false)
    handleImageFiles(e.dataTransfer.files)
  }

  function handleClose() {
    stopCamera()
    onClose()
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const cleanTitle = form.title.trim()
    const parsedPrice = Math.round(Number(form.price))
    if (cleanTitle.length < 2 || cleanTitle.length > 120) {
      setError('Item title must be between 2 and 120 characters.')
      modalCardRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setError('Please enter a valid whole-number price in Rs.')
      modalCardRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (!form.sellerName.trim() || !form.contact.trim()) {
      setError('Please provide your name and contact info so buyers can reach you.')
      modalCardRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    stopCamera()
    setSubmitting(true)
    setError('')
    try {
      await onCreate({
        title: cleanTitle,
        price: parsedPrice,
        category: form.category,
        condition: form.condition,
        meetupSpot: form.meetupSpot,
        description:
          form.description.trim().slice(0, 2000) ||
          'Available for pickup on UMT campus.',
        sellerName: form.sellerName.trim(),
        sellerDept: form.sellerDept.trim() || 'UMT Student',
        contact: form.contact.trim(),
        imageUrl: form.images[0] || '',
        images: form.images,
      })
    } catch (err) {
      setError(err?.message || 'Could not publish listing. Please try again.')
      modalCardRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSubmitting(false)
    }
  }

  const canAddMore = form.images.length < MAX_PHOTOS

  return (
    <div className="modal-backdrop" onClick={handleClose}>
      <div
        ref={modalCardRef}
        className="modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3>{initialProduct ? 'Edit Listing' : 'Sell an Item at UMT'}</h3>
          <button type="button" className="close-btn" onClick={handleClose} aria-label="Close">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && (
              <p
                style={{
                  margin: '0 0 14px',
                  padding: '10px 12px',
                  border: '1px solid var(--coral)',
                  background: '#fde8e4',
                  color: 'var(--coral)',
                  fontSize: '13px',
                  fontWeight: 700,
                }}
              >
                {error}
              </p>
            )}

            <div className="form-grid">
              <div className="form-group full">
                <label>
                  Item Photos ({form.images.length}/{MAX_PHOTOS})
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={(e) => handleImageFiles(e.target.files)}
                />

                {isCameraOpen ? (
                  <div className="camera-box">
                    <video ref={videoRef} autoPlay playsInline muted />
                    <div className="camera-controls">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={stopCamera}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="btn btn-coral btn-sm"
                        onClick={capturePhoto}
                      >
                        Capture Photo
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {form.images.length > 0 && (
                      <div className="upload-thumbs-grid">
                        {form.images.map((src, idx) => (
                          <div key={`${src.slice(0, 24)}-${idx}`} className="upload-thumb-item">
                            <img src={src} alt={`Upload ${idx + 1}`} />
                            {idx === 0 && <span className="upload-cover-badge">Cover</span>}
                            <button
                              type="button"
                              className="upload-thumb-remove"
                              aria-label="Remove photo"
                              onClick={() => removePhoto(idx)}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {canAddMore && (
                      <>
                        <div
                          className={`upload-zone ${isDragging ? 'dragging' : ''}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => fileInputRef.current?.click()}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              fileInputRef.current?.click()
                            }
                          }}
                          onDragOver={(e) => {
                            e.preventDefault()
                            setIsDragging(true)
                          }}
                          onDragLeave={() => setIsDragging(false)}
                          onDrop={handleDrop}
                        >
                          <div className="upload-zone-title">
                            Click to upload photos or drag &amp; drop (up to {MAX_PHOTOS})
                          </div>
                          <div className="upload-zone-sub">
                            JPG, PNG, or WebP
                          </div>
                        </div>
                        <div className="upload-actions">
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            Choose Files
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={openCamera}
                          >
                            Use Camera
                          </button>
                        </div>
                      </>
                    )}
                  </>
                )}
              </div>

              <div className="form-group full">
                <label htmlFor="sell-title">Item Title *</label>
                <input
                  id="sell-title"
                  name="title"
                  maxLength={120}
                  className="form-input"
                  placeholder="e.g. Calculus Thomas 14th Edition"
                  value={form.title}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="sell-price">Price (PKR / Rs.) *</label>
                <input
                  id="sell-price"
                  name="price"
                  type="number"
                  min="1"
                  className="form-input"
                  placeholder="e.g. 1500"
                  value={form.price}
                  onWheel={(e) => e.currentTarget.blur()}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="sell-category">Category</label>
                <select
                  id="sell-category"
                  name="category"
                  className="form-input"
                  value={form.category}
                  onChange={handleChange}
                >
                  {selectableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="sell-condition">Condition</label>
                <select
                  id="sell-condition"
                  name="condition"
                  className="form-input"
                  value={form.condition}
                  onChange={handleChange}
                >
                  {CONDITIONS.map((cond) => (
                    <option key={cond} value={cond}>
                      {cond}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="sell-spot">UMT Meetup Spot</label>
                <select
                  id="sell-spot"
                  name="meetupSpot"
                  className="form-input"
                  value={form.meetupSpot}
                  onChange={handleChange}
                >
                  {UMT_MEETUP_SPOTS.map((spot) => (
                    <option key={spot} value={spot}>
                      {spot}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="sell-seller">Your Name *</label>
                <input
                  id="sell-seller"
                  name="sellerName"
                  className="form-input"
                  placeholder="e.g. Ali Hassan"
                  value={form.sellerName}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="sell-dept">Department &amp; Semester</label>
                <input
                  id="sell-dept"
                  name="sellerDept"
                  className="form-input"
                  placeholder="e.g. BSCS • 4th Sem"
                  value={form.sellerDept}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group full">
                <label htmlFor="sell-contact">WhatsApp or UMT Email *</label>
                <input
                  id="sell-contact"
                  name="contact"
                  className="form-input"
                  placeholder="e.g. 0300-1234567 or name@umt.edu.pk"
                  value={form.contact}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group full">
                <label htmlFor="sell-desc">Description</label>
                <textarea
                  id="sell-desc"
                  name="description"
                  maxLength={2000}
                  className="form-input"
                  placeholder="Mention any flaws, included accessories, or preferred meetup times..."
                  value={form.description}
                  onChange={handleChange}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-coral" disabled={submitting}>
              {submitting
                ? 'Saving...'
                : initialProduct
                  ? 'Save Changes'
                  : 'Publish Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
