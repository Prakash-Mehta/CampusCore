import { useState, useEffect } from 'react'
import { useSearchParams, Link, useNavigate } from 'react-router-dom'
import api from '../services/api'

// Mirrors the backend's ResetPasswordRequest.newPassword rule (and the same
// rule Register.jsx already applies) - existing password rules unchanged.
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{8,}$/
const PASSWORD_ERROR_MESSAGE =
  'Password must be 8+ characters and include uppercase, lowercase & special character'
const INVALID_LINK_MESSAGE = 'This password reset link is invalid or has expired.'

const ResetPassword = () => {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const navigate = useNavigate()

  // 'checking' | 'valid' | 'invalid'
  const [tokenStatus, setTokenStatus] = useState('checking')

  const [formData, setFormData] = useState({ newPassword: '', confirmPassword: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (!token) {
      setTokenStatus('invalid')
      return
    }

    let cancelled = false
    api
      .get('/auth/validate-reset-token', { params: { token } })
      .then(() => {
        if (!cancelled) setTokenStatus('valid')
      })
      .catch(() => {
        if (!cancelled) setTokenStatus('invalid')
      })

    return () => {
      cancelled = true
    }
  }, [token])

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: '' })
  }

  const validateForm = () => {
    const newErrors = {}
    if (!formData.newPassword) {
      newErrors.newPassword = 'Password is required'
    } else if (!PASSWORD_REGEX.test(formData.newPassword)) {
      newErrors.newPassword = PASSWORD_ERROR_MESSAGE
    }
    if (formData.newPassword !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateForm()) return

    setLoading(true)
    setErrors({})
    try {
      await api.post('/auth/reset-password', {
        token,
        newPassword: formData.newPassword
      })
      setSuccess(true)
      setTimeout(() => navigate('/login', { replace: true }), 2500)
    } catch (err) {
      const message = err.response?.data?.message || INVALID_LINK_MESSAGE
      // A token that expired/was used between page-load and submit surfaces
      // here too - fall back to the same invalid-link screen.
      if (err.response?.status === 400 && /invalid or has expired/i.test(message)) {
        setTokenStatus('invalid')
      } else {
        setErrors({ form: message })
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page-bg cc-page">
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5">
            <div className="card auth-card">
              <div className="card-body p-5">
                <div className="text-center mb-4">
                  <div className="register-icon-wrapper mb-3">
                    <i className="bi bi-shield-lock"></i>
                  </div>
                  <h2 className="register-title" style={{ fontSize: '1.9rem' }}>Reset Password</h2>
                </div>

                {tokenStatus === 'checking' && (
                  <div className="text-center py-4">
                    <span className="spinner-border spinner-border-sm me-2"></span>
                    Checking your reset link...
                  </div>
                )}

                {tokenStatus === 'invalid' && (
                  <>
                    <div className="alert alert-danger" role="alert">
                      <i className="bi bi-exclamation-triangle-fill me-2"></i>
                      {INVALID_LINK_MESSAGE}
                    </div>
                    <div className="d-grid">
                      <Link to="/forgot-password" className="btn btn-primary">
                        Request a New Link
                      </Link>
                    </div>
                  </>
                )}

                {tokenStatus === 'valid' && !success && (
                  <form onSubmit={handleSubmit}>
                    {errors.form && (
                      <div className="alert alert-danger" role="alert">
                        <i className="bi bi-exclamation-triangle-fill me-2"></i>
                        {errors.form}
                      </div>
                    )}
                    <div className="mb-3">
                      <label htmlFor="newPassword" className="form-label">New Password</label>
                      <input
                        type="password"
                        className={`form-control ${errors.newPassword ? 'is-invalid' : ''}`}
                        id="newPassword"
                        name="newPassword"
                        value={formData.newPassword}
                        onChange={handleChange}
                        required
                        autoFocus
                      />
                      {errors.newPassword && <div className="invalid-feedback">{errors.newPassword}</div>}
                    </div>
                    <div className="mb-3">
                      <label htmlFor="confirmPassword" className="form-label">Confirm Password</label>
                      <input
                        type="password"
                        className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
                        id="confirmPassword"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required
                      />
                      {errors.confirmPassword && <div className="invalid-feedback">{errors.confirmPassword}</div>}
                    </div>
                    <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          Resetting...
                        </>
                      ) : (
                        'Reset Password'
                      )}
                    </button>
                  </form>
                )}

                {success && (
                  <div className="alert alert-success" role="alert">
                    <i className="bi bi-check-circle-fill me-2"></i>
                    Your password has been reset successfully. Redirecting you to login...
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ResetPassword
