import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import { getAdmissionStatusBadge } from '../utils/badgeUtils'

const CheckAdmissionStatus = () => {
  const [applicationNumber, setApplicationNumber] = useState('')
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const handleCheck = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setStatus(null)

    try {
      const response = await api.get('/admission/check-status', {
        params: { applicationNumber }
      })
      setStatus(response.data.data)
    } catch (err) {
      setError(err.response?.data?.message || 'No application found with the provided details')
    } finally {
      setLoading(false)
    }
  }

  const handleRegisterNow = () => {
    // Navigate to register page with Application Number pre-filled via URL state
    navigate('/register', {
      state: {
        applicationNumber: status.applicationNumber
      }
    })
  }

  return (
    <div className="status-page cc-page">
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-md-8">
            <div className="cc-section-head center" style={{ maxWidth: '100%' }}>
              <span className="cc-eyebrow">Admissions</span>
              <h1 className="cc-section-title" style={{ fontSize: 'clamp(1.8rem, 4vw, 2.3rem)' }}>
                Check Admission Status
              </h1>
            </div>

            <div className="card shadow-sm">
              <div className="card-header bg-info text-white text-center py-4">
                <h2 className="mb-0 h4">
                  <i className="bi bi-search me-2"></i>
                  Application Lookup
                </h2>
                <p className="mb-0 mt-2">Enter your Application Number to check its status</p>
              </div>
              <div className="card-body p-4">
                <form onSubmit={handleCheck}>
                  <div className="mb-3">
                    <label htmlFor="applicationNumber" className="form-label">Application Number</label>
                    <input
                      type="text"
                      className="form-control"
                      id="applicationNumber"
                      value={applicationNumber}
                      onChange={(e) => setApplicationNumber(e.target.value)}
                      placeholder="e.g. APP00001"
                    />
                  </div>
                  <div className="text-center">
                    <button
                      type="submit"
                      className="btn btn-info btn-lg px-5"
                      disabled={loading || !applicationNumber}
                    >
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2"></span>
                          Checking...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-search me-2"></i>Check Status
                        </>
                      )}
                    </button>
                  </div>
                </form>

                {error && (
                  <div className="alert alert-danger mt-4">
                    <i className="bi bi-exclamation-triangle-fill me-2"></i>
                    {error}
                  </div>
                )}

                {status && (
                  <div className="mt-4">
                    {/* Pending */}
                    {status.status === 'Pending' && (
                      <div className="alert alert-warning">
                        <h5><i className="bi bi-hourglass-split me-2"></i>Application Submitted</h5>
                        <p className="mb-1">
                          <strong>{status.fullName}</strong> — Application <strong>{status.applicationNumber}</strong>
                        </p>
                        <p className="mb-0">Your application has been received and is awaiting review by the admissions team. Please check back later.</p>
                      </div>
                    )}

                    {/* Under Review */}
                    {status.status === 'Under Review' && (
                      <div className="alert alert-info">
                        <h5><i className="bi bi-eye me-2"></i>Under Review</h5>
                        <p className="mb-1">
                          <strong>{status.fullName}</strong> — Application <strong>{status.applicationNumber}</strong>
                        </p>
                        <p className="mb-0">Your application is actively being reviewed by the admissions team.</p>
                      </div>
                    )}

                    {/* Rejected */}
                    {status.status === 'Rejected' && (
                      <div className="alert alert-danger">
                        <h5><i className="bi bi-x-circle-fill me-2"></i>Application Not Approved</h5>
                        <table className="table table-borderless mb-0 mt-2">
                          <tbody>
                            <tr>
                              <td><strong>Name:</strong></td>
                              <td>{status.fullName}</td>
                            </tr>
                            <tr>
                              <td><strong>Application:</strong></td>
                              <td>{status.applicationNumber}</td>
                            </tr>
                            <tr>
                              <td><strong>Status:</strong></td>
                              <td><span className={`badge rounded-pill border px-3 ${getAdmissionStatusBadge(status.status)}`}>{status.status}</span></td>
                            </tr>
                            {status.remarks && (
                              <tr>
                                <td><strong>Remarks:</strong></td>
                                <td>{status.remarks}</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Approved */}
                    {status.status === 'Approved' && (
                      <div className="alert alert-success">
                        <h5><i className="bi bi-check-circle-fill me-2"></i>Admission Approved!</h5>
                        <p className="mb-3">Congratulations! Your admission has been approved. Use your Roll Number to register your account.</p>
                        <table className="table table-borderless mb-3">
                          <tbody>
                            <tr>
                              <td><strong>Name:</strong></td>
                              <td>{status.fullName}</td>
                            </tr>
                            <tr>
                              <td><strong>Application:</strong></td>
                              <td>{status.applicationNumber}</td>
                            </tr>
                            <tr>
                              <td><strong>Applied Class:</strong></td>
                              <td>{status.appliedClass}</td>
                            </tr>
                            <tr>
                              <td><strong>Status:</strong></td>
                              <td><span className="badge bg-success">Approved</span></td>
                            </tr>
                            <tr>
                              <td><strong>Roll Number:</strong></td>
                              <td>
                                <span className="badge bg-primary fs-6 px-3 py-2">
                                  <i className="bi bi-123 me-2"></i>{status.rollNo}
                                </span>
                              </td>
                            </tr>
                          </tbody>
                        </table>
                        <div className="d-grid">
                          <button
                            className="btn btn-success btn-lg"
                            onClick={handleRegisterNow}
                          >
                            <i className="bi bi-person-plus-fill me-2"></i>Register Now
                          </button>
                        </div>
                        <p className="text-muted small mt-2 mb-0">
                          <i className="bi bi-info-circle me-1"></i>
                          Your Application Number will be pre-filled on the registration page.
                        </p>
                      </div>
                    )}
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

export default CheckAdmissionStatus
