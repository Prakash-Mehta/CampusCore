import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import RequiredLabel from '../components/RequiredLabel'
import { PHONE_HTML_PATTERN } from '../utils/validation'

const StudentProfile = () => {
  const { studentId } = useParams()
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({ email: '', phone: '' })
  const [message, setMessage] = useState({ type: '', text: '' })

  const id = studentId || user?.studentId
  const isOwnProfile = user?.studentId && String(user.studentId) === String(id)

  useEffect(() => {
    fetchProfile()
  }, [studentId])

  const fetchProfile = async () => {
    try {
      if (!id) return

      setFetchError(null)
      const response = await api.get(`/studentmanagement/profile/${id}`)
      setProfile(response.data.data)
      setFormData({
        email: response.data.data.email || '',
        phone: response.data.data.phone || ''
      })
    } catch (error) {
      console.error('Error fetching profile:', error)
      if (error.response?.status === 403) {
        setFetchError('forbidden')
      } else if (error.response?.status === 404) {
        setFetchError('notfound')
      } else {
        setFetchError('generic')
      }
    } finally {
      setLoading(false)
    }
  }

  const startEdit = () => {
    setFormData({
      email: profile.email || '',
      phone: profile.phone || ''
    })
    setEditing(true)
  }

  const cancelEdit = () => {
    setFormData({
      email: profile.email || '',
      phone: profile.phone || ''
    })
    setEditing(false)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put(`/studentmanagement/profile/${id}`, formData)
      setMessage({ type: 'success', text: 'Profile updated successfully!' })
      setEditing(false)
      await fetchProfile()
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.response?.data?.message || 'Failed to update profile'
      })
    } finally {
      setSaving(false)
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    }
  }

  if (loading) {
    return <LoadingSpinner />
  }

  if (fetchError === 'forbidden') {
    return (
      <div className="container py-5">
        <div className="alert alert-danger d-flex align-items-center">
          <i className="bi bi-shield-lock-fill fs-4 me-2"></i>
          You are not authorized to view this profile.
        </div>
      </div>
    )
  }

  if (fetchError === 'notfound') {
    return (
      <div className="container py-5">
        <div className="alert alert-warning d-flex align-items-center">
          <i className="bi bi-person-x-fill fs-4 me-2"></i>
          Student profile not found.
        </div>
      </div>
    )
  }

  if (fetchError === 'generic' || !profile) {
    return (
      <div className="container py-5">
        <div className="alert alert-warning d-flex align-items-center">
          <i className="bi bi-exclamation-triangle-fill fs-4 me-2"></i>
          Something went wrong loading this profile. Please try again.
        </div>
      </div>
    )
  }

  return (
    <div className="container py-5">
      <h1 className="mb-4">
        <i className="bi bi-person-badge text-primary me-2"></i>
        Student Profile
      </h1>

      {message.text && (
        <div className={`alert alert-${message.type} alert-dismissible fade show`} role="alert">
          {message.text}
          <button type="button" className="btn-close" onClick={() => setMessage({ type: '', text: '' })}></button>
        </div>
      )}

      <div className="card shadow-sm">
        <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
          <h5 className="mb-0">
            <i className="bi bi-info-circle me-2"></i>Student Information
          </h5>
          {isOwnProfile && !editing && (
            <button className="btn btn-sm btn-light" onClick={startEdit}>
              <i className="bi bi-pencil-square me-1"></i>Edit
            </button>
          )}
        </div>
        <div className="card-body">
          <form onSubmit={handleSubmit}>
            <table className="table table-borderless mb-0">
              <tbody>
                <tr>
                  <td style={{ width: '200px' }}><strong>Name:</strong></td>
                  <td>{profile.username}</td>
                </tr>
                <tr>
                  <td><strong>Roll Number:</strong></td>
                  <td>{profile.rollNo}</td>
                </tr>
                <tr>
                  <td><strong>Class:</strong></td>
                  <td>{profile.className}</td>
                </tr>
                <tr>
                  <td>
                    <RequiredLabel htmlFor="student-email" className="mb-0" required>
                      <strong>Email:</strong>
                    </RequiredLabel>
                  </td>
                  <td>
                    {editing ? (
                      <input
                        id="student-email"
                        type="email"
                        className="form-control form-control-sm"
                        style={{ maxWidth: '320px' }}
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        required
                      />
                    ) : (
                      profile.email || <span className="text-muted">Not set</span>
                    )}
                  </td>
                </tr>
                <tr>
                  <td>
                    <RequiredLabel htmlFor="student-phone" className="mb-0">
                      <strong>Phone:</strong>
                    </RequiredLabel>
                  </td>
                  <td>
                    {editing ? (
                      <input
                        id="student-phone"
                        type="tel"
                        className="form-control form-control-sm"
                        style={{ maxWidth: '320px' }}
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="10-digit mobile number"
                        pattern={PHONE_HTML_PATTERN}
                        maxLength={13}
                        title="Enter a valid Indian phone number, e.g. 9876543210 or +919876543210"
                      />
                    ) : (
                      profile.phone || <span className="text-muted">Not set</span>
                    )}
                  </td>
                </tr>
              </tbody>
            </table>

            {editing && (
              <div className="mt-3">
                <button type="submit" className="btn btn-primary me-2" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button type="button" className="btn btn-outline-secondary" onClick={cancelEdit} disabled={saving}>
                  Cancel
                </button>
              </div>
            )}
          </form>

          {isOwnProfile && !editing && (
            <p className="text-muted small mt-3 mb-0">
              <i className="bi bi-shield-lock me-1"></i>
              Username, roll number, and class are managed by the administration and can't be changed here.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export default StudentProfile
