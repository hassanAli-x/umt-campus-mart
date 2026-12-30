import { useState } from 'react'
import { supabase } from '../supabaseClient'

export default function AuthModal({
  initialPrompt = '',
  initialMode = 'signin',
  onClose,
  onSuccess,
}) {
  const [mode, setMode] = useState(initialMode) // 'signin' | 'signup' | 'reset' | 'update-password'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [department, setDepartment] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState(initialPrompt)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setInfo('')

    if (mode === 'update-password') {
      if (!password || password.length < 6) {
        setError('New password must be at least 6 characters.')
        return
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
      setLoading(true)
      try {
        const { data, error: updateError } = await supabase.auth.updateUser({
          password,
        })
        if (updateError) {
          setError(updateError.message)
          return
        }
        onSuccess(data.user, 'Password updated successfully!')
      } finally {
        setLoading(false)
      }
      return
    }

    const normalizedEmail = email.trim().toLowerCase()
    if (!normalizedEmail) {
      setError('Please enter your UMT email.')
      return
    }
    if (!normalizedEmail.endsWith('@umt.edu.pk')) {
      setError('Access is restricted to UMT students. Use your @umt.edu.pk email.')
      return
    }

    if (mode === 'reset') {
      setLoading(true)
      try {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(
          normalizedEmail,
          { redirectTo: window.location.origin }
        )
        if (resetError) {
          setError(resetError.message)
          return
        }
        setInfo('Password reset link sent! Check your @umt.edu.pk inbox.')
        setMode('signin')
      } finally {
        setLoading(false)
      }
      return
    }

    if (!password) {
      setError('Please enter your password.')
      return
    }
    if (mode === 'signup' && !fullName.trim()) {
      setError('Please enter your full name.')
      return
    }

    setLoading(true)
    try {
      if (mode === 'signin') {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        })
        if (signInError) {
          setError(signInError.message)
          return
        }
        onSuccess(data.user)
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              department: department.trim() || 'UMT Student',
            },
          },
        })
        if (signUpError) {
          setError(signUpError.message)
          return
        }
        if (data.session) {
          onSuccess(data.user)
        } else {
          setInfo('Account created! Check your email to confirm, then sign in.')
          setMode('signin')
        }
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            {mode === 'signin'
              ? 'Sign in to UMT Mart'
              : mode === 'signup'
                ? 'Create UMT Student Account'
                : mode === 'update-password'
                  ? 'Set New Password'
                  : 'Reset Password'}
          </h3>
          <button type="button" className="close-btn" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {info && (
              <p
                style={{
                  margin: '0 0 14px',
                  padding: '10px 12px',
                  border: '1px solid var(--teal)',
                  background: 'var(--cream)',
                  color: 'var(--teal)',
                  fontSize: '13px',
                  fontWeight: 600,
                }}
              >
                {info}
              </p>
            )}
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
              {mode === 'signup' && (
                <>
                  <div className="form-group">
                    <label htmlFor="auth-name">Full Name *</label>
                    <input
                      id="auth-name"
                      className="form-input"
                      placeholder="e.g. Hamza Tariq"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="auth-dept">Department &amp; Sem</label>
                    <input
                      id="auth-dept"
                      className="form-input"
                      placeholder="e.g. BSCS • 5th Sem"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                    />
                  </div>
                </>
              )}

              {mode !== 'update-password' && (
                <div className="form-group full">
                  <label htmlFor="auth-email">UMT Student Email (@umt.edu.pk) *</label>
                  <input
                    id="auth-email"
                    type="email"
                    className="form-input"
                    placeholder="f2023...@umt.edu.pk"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              )}

              {mode !== 'reset' && (
                <div className="form-group full">
                  <label htmlFor="auth-password">
                    {mode === 'update-password' ? 'New Password *' : 'Password *'}
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    className="form-input"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              )}

              {mode === 'update-password' && (
                <div className="form-group full">
                  <label htmlFor="auth-confirm-password">Confirm New Password *</label>
                  <input
                    id="auth-confirm-password"
                    type="password"
                    className="form-input"
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              )}
            </div>

            {mode !== 'update-password' && (
              <div
                style={{
                  marginTop: '14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                  fontSize: '13px',
                  color: 'var(--text-light)',
                }}
              >
                {mode === 'signin' ? (
                  <>
                    <span>
                      New to UMT Mart?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setMode('signup')
                          setError('')
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          fontWeight: 600,
                          color: 'var(--teal)',
                          textDecoration: 'underline',
                        }}
                      >
                        Create an account
                      </button>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset')
                        setError('')
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontWeight: 600,
                        color: 'var(--coral)',
                      }}
                    >
                      Forgot password?
                    </button>
                  </>
                ) : (
                  <span>
                    Remember your password?{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signin')
                        setError('')
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontWeight: 600,
                        color: 'var(--teal)',
                        textDecoration: 'underline',
                      }}
                    >
                      Sign in
                    </button>
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-coral" disabled={loading}>
              {loading
                ? 'Please wait...'
                : mode === 'signin'
                  ? 'Sign In'
                  : mode === 'signup'
                    ? 'Create Account'
                    : mode === 'update-password'
                      ? 'Update Password'
                      : 'Send Reset Link'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
