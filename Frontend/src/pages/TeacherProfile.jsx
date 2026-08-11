import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import RequiredLabel from '../components/RequiredLabel'
import { useFormChange } from '../hooks/useFormChange'
import { PHONE_HTML_PATTERN_OPTIONAL } from '../utils/validation'

const TeacherProfile = () => {
  const { teacherId } = useParams()
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    phone: ''
  })
  const [message, setMessage] = useState({ type: '', text: '' })
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    fetchProfile()
  }, [teacherId])

  const fetchProfile = async () => {
    try {
      const id = teacherId || user?.teacherId
      if (!id) return

      const response = await api.get(`/teachermanagement/profile/${id}`)
      const profileData = response.data.data
      setProfile(profileData)
      // Initialize form data with current profile
      setFormData({
        email: profileData.teacher.email || '',
        phone: profileData.teacher.phone || ''
      })
    } catch (error) {
      console.error('Error fetching profile:', error)
      setLoadError(error.response?.data?.message || 'Unable to load teacher profile.')
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = () => {
    setEditMode(true)
  }

  const handleCancel = () => {
    setEditMode(false)
    // Reset form data to current profile
    setFormData({
      email: profile.teacher.email || '',
      phone: profile.teacher.phone || ''
    })
    setMessage({ type: '', text: '' })
  }

  const handleChange = useFormChange(formData, setFormData)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const id = teacherId || user?.teacherId
      await api.put(`/teachermanagement/profile/${id}`, formData)

      setMessage({ type: 'success', text: 'Profile updated successfully!' })
      setEditMode(false)
      await fetchProfile()
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.response?.data?.message || 'Failed to update profile. Please try again.'
      })
    } finally {
      setSaving(false)
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    }
  }

  if (loading) {
    return <LoadingSpinner />
  }

  if (!profile) {
    return (
      <div className="container py-5">
        <div className="alert alert-warning">{loadError || 'Unable to load teacher profile.'}</div>
      </div>
    )
  }

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1>
          <i className="bi bi-person-badge text-primary me-2"></i>
          Teacher Profile
        </h1>
        {!editMode && (
          <button className="btn btn-warning" onClick={handleEdit}>
            <i className="bi bi-pencil-fill me-2"></i>Edit Profile
          </button>
        )}
      </div>

      {message.text && (
        <div className={`alert alert-${message.type} alert-dismissible fade show`} role="alert">
          <i className={`bi ${message.type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'} me-2`}></i>
          {message.text}
          <button type="button" className="btn-close" onClick={() => setMessage({ type: '', text: '' })}></button>
        </div>
      )}

      <div className="row g-4">
        {/* Teacher Information */}
        <div className="col-md-6">
          <div className="card shadow-sm">
            <div className="card-header bg-primary text-white">
              <h5 className="mb-0">
                <i className="bi bi-info-circle me-2"></i>Teacher Information
              </h5>
            </div>
            <div className="card-body">
              {!editMode ? (
                <table className="table table-borderless">
                  <tbody>
                    <tr>
                      <td><strong>Name:</strong></td>
                      <td>{profile.teacher.username}</td>
                    </tr>
                    <tr>
                      <td><strong>Subject:</strong></td>
                      <td>{profile.teacher.subject || '-'}</td>
                    </tr>
                    <tr>
                      <td><strong>Qualification:</strong></td>
                      <td>{profile.teacher.qualification || '-'}</td>
                    </tr>
                    <tr>
                      <td><strong>Email:</strong></td>
                      <td>{profile.teacher.email || '-'}</td>
                    </tr>
                    <tr>
                      <td><strong>Phone:</strong></td>
                      <td>{profile.teacher.phone || '-'}</td>
                    </tr>
                  </tbody>
                </table>
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <RequiredLabel htmlFor="teacher-name">
                      <strong>Name:</strong>
                    </RequiredLabel>
                    <input
                      id="teacher-name"
                      type="text"
                      className="form-control"
                      value={profile.teacher.username}
                      disabled
                    />
                    <small className="text-muted">Name cannot be changed</small>
                  </div>
                  <div className="mb-3">
                    <RequiredLabel htmlFor="teacher-subject-display">
                      <strong>Subject:</strong>
                    </RequiredLabel>
                    <input
                      id="teacher-subject-display"
                      type="text"
                      className="form-control"
                      value={profile.teacher.subject || ''}
                      disabled
                    />
                  </div>
                  <div className="mb-3">
                    <RequiredLabel htmlFor="teacher-qualification-display">
                      <strong>Qualification:</strong>
                    </RequiredLabel>
                    <input
                      id="teacher-qualification-display"
                      type="text"
                      className="form-control"
                      value={profile.teacher.qualification || ''}
                      disabled
                    />
                  </div>
                  <div className="mb-3">
                    <RequiredLabel htmlFor="teacher-email" required>
                      <strong>Email:</strong>
                    </RequiredLabel>
                    <input
                      id="teacher-email"
                      type="email"
                      className="form-control"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Enter email"
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <RequiredLabel htmlFor="teacher-phone">
                      <strong>Phone:</strong>
                    </RequiredLabel>
                    <input
                      id="teacher-phone"
                      type="tel"
                      className="form-control"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      pattern={PHONE_HTML_PATTERN_OPTIONAL}
                      maxLength={13}
                      title="Enter a valid 10-digit Indian mobile number starting with 6-9, optionally prefixed with +91"
                      placeholder="e.g. 9876543210 or +919876543210"
                    />
                  </div>
                  <p className="text-muted small">
                    <i className="bi bi-shield-lock me-1"></i>
                    Name, subject, and qualification are managed by the administration and can't be changed here.
                  </p>
                  <div className="d-flex gap-2">
                    <button type="submit" className="btn btn-success" disabled={saving}>
                      <i className="bi bi-check-circle me-2"></i>{saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={handleCancel} disabled={saving}>
                      <i className="bi bi-x-circle me-2"></i>Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Status Card */}
        <div className="col-md-6">
          <div className="card shadow-sm">
            <div className="card-header bg-success text-white">
              <h5 className="mb-0">
                <i className="bi bi-check-circle me-2"></i>Status
              </h5>
            </div>
            <div className="card-body">
              <div className="text-center py-4">
                <i className="bi bi-person-check" style={{ fontSize: '64px', color: '#28a745' }}></i>
                <h4 className="mt-3">{profile.stats.status}</h4>
                <p className="text-muted">Currently teaching</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default TeacherProfile
