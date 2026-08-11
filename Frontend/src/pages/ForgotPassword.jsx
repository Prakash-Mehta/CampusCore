import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { isValidEmail, EMAIL_ERROR_MESSAGE } from '../utils/validation'

// Generic message shown on every submission, whether or not the email
// matched an account - the backend never reveals which case it was, so the
// frontend must not either. See AuthController#forgotPassword.
const GENERIC_SUCCESS_MESSAGE =
  'If an account with this email exists, a password reset link has been sent.'

const ForgotPassword = () => {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!isValidEmail(email)) {
      setError(EMAIL_ERROR_MESSAGE)
      return
    }

    setLoading(true)
    try {
      await api.post('/auth/forgot-password', { email: email.trim() })
    } catch (err) {
      // Even on a network/validation error we still don't want to leak
      // whether the email exists, so we fall through to the same generic
      // success state rather than showing a distinct error path here.
    } finally {
      setLoading(false)
      setSubmitted(true)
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
                    <i className="bi bi-key"></i>
                  </div>
                  <h2 className="register-title" style={{ fontSize: '1.9rem' }}>Forgot Password?</h2>
                  <p className="register-subtitle">
                    Enter your registered email and we'll send you a link to reset your password.
                  </p>
                </div>

                {submitted ? (
                  <div className="alert alert-success" role="alert">
                    <i className="bi bi-check-circle-fill me-2"></i>
                    {GENERIC_SUCCESS_MESSAGE}
                  </div>
                ) : (
                  <form onSubmit={handleSubmit}>
                    {error && (
                      <div className="alert alert-danger" role="alert">
                        <i className="bi bi-exclamation-triangle-fill me-2"></i>
                        {error}
                      </div>
                    )}
                    <div className="mb-3">
                      <label htmlFor="email" className="form-label">Email</label>
                      <input
                        type="email"
                        className={`form-control ${error ? 'is-invalid' : ''}`}
                        id="email"
                        name="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value)
                          setError('')
                        }}
                        required
                        autoFocus
                      />
                    </div>
                    <button type="submit" className="btn btn-primary w-100 mb-3" disabled={loading}>
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          Sending...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-send me-2"></i>Send Reset Link
                        </>
                      )}
                    </button>
                  </form>
                )}

                <div className="text-center">
                  <Link to="/login">
                    <i className="bi bi-arrow-left me-1"></i>Back to Login
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ForgotPassword
