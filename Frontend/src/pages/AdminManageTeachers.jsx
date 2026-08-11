import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import AlertMessage from '../components/AlertMessage'
import BackToDashboardButton from '../components/BackToDashboardButton'
import RequiredLabel from '../components/RequiredLabel'
import { PHONE_HTML_PATTERN, PHONE_HTML_PATTERN_OPTIONAL } from '../utils/validation'

const AdminManageTeachers = () => {
  const navigate = useNavigate()
  const [teachers, setTeachers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingTeacher, setEditingTeacher] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    phone: '',
    subject: ''
  })
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [teacherToDelete, setTeacherToDelete] = useState(null)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [search, setSearch] = useState('')
  const [fetchError, setFetchError] = useState(false)

  // Pending (unclaimed) teacher invites + reissue flow
  const [pendingInvites, setPendingInvites] = useState([])
  const [loadingInvites, setLoadingInvites] = useState(true)
  const [showReissueModal, setShowReissueModal] = useState(false)
  const [inviteToReissue, setInviteToReissue] = useState(null)
  const [reissuing, setReissuing] = useState(false)

  useEffect(() => {
    fetchTeachers()
    fetchPendingInvites()
  }, [])

  const handleBack = () => {
    navigate(-1)
  }

  const fetchTeachers = async () => {
    try {
      const response = await api.get('/user/teachers')
      setTeachers(response.data.data)
      setFetchError(false)
    } catch (error) {
      console.error('Error fetching teachers:', error)
      setMessage({ type: 'danger', text: 'Failed to load teachers' })
      setFetchError(true)
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } finally {
      setLoading(false)
    }
  }

  const fetchPendingInvites = async () => {
    try {
      const response = await api.get('/user/teacher-invites')
      setPendingInvites(response.data.data)
    } catch (error) {
      console.error('Error fetching pending invites:', error)
    } finally {
      setLoadingInvites(false)
    }
  }

  const handleReissueClick = (invite) => {
    setInviteToReissue(invite)
    setShowReissueModal(true)
  }

  const confirmReissue = async () => {
    if (!inviteToReissue) return
    setReissuing(true)
    try {
      await api.post(`/user/teacher-invites/${inviteToReissue.inviteId}/reissue`)
      setMessage({ type: 'success', text: 'A new invite code has been generated and emailed successfully.' })
      setShowReissueModal(false)
      setInviteToReissue(null)
      fetchPendingInvites()
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.response?.data?.message || 'Failed to reissue invite'
      })
      setShowReissueModal(false)
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } finally {
      setReissuing(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    try {
      if (editingTeacher) {
        await api.put(`/user/teachers/${editingTeacher.teacherId}`, formData)
        setMessage({ type: 'success', text: 'Teacher updated successfully!' })
      } else {
        await api.post('/user/teachers', {
          email: formData.email,
          phone: formData.phone,
          subject: formData.subject
        })
        setMessage({ type: 'success', text: 'Invite code emailed to the teacher!' })
      }
      setShowModal(false)
      resetForm()
      fetchTeachers()
      fetchPendingInvites()
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } catch (error) {
      const backendMessage = error.response?.data?.message
      const friendlyMessage = backendMessage === 'Duplicate record exists'
        ? 'That username is already taken. Please choose a different username.'
        : (backendMessage || 'Operation failed')
      setMessage({
        type: 'danger',
        text: friendlyMessage
      })
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = async (teacherId) => {
    try {
      const response = await api.get(`/user/teachers/${teacherId}`)
      const teacher = response.data.data
      setFormData({
        username: teacher.username,
        password: '',
        email: teacher.email || '',
        phone: teacher.phone || '',
        subject: teacher.subject
      })
      setEditingTeacher(teacher)
      setShowModal(true)
    } catch (error) {
      setMessage({ type: 'danger', text: 'Failed to load teacher data' })
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    }
  }

  const handleDeleteClick = (teacher) => {
    setTeacherToDelete(teacher)
    setShowDeleteModal(true)
  }

  const confirmDelete = async () => {
    if (!teacherToDelete) return

    try {
      await api.delete(`/user/teachers/${teacherToDelete.teacherId}`)
      setMessage({ type: 'success', text: 'Teacher deleted successfully!' })
      setShowDeleteModal(false)
      setTeacherToDelete(null)
      fetchTeachers()
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } catch (error) {
      setMessage({ type: 'danger', text: 'Failed to delete teacher' })
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    }
  }

  const resetForm = () => {
    setFormData({
      username: '',
      password: '',
      email: '',
      phone: '',
      subject: ''
    })
    setEditingTeacher(null)
  }

  const openModal = () => {
    resetForm()
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    resetForm()
  }

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return teachers
    return teachers.filter(
      (t) =>
        t.username?.toLowerCase().includes(q) ||
        t.subject?.toLowerCase().includes(q) ||
        t.email?.toLowerCase().includes(q) ||
        t.phone?.toLowerCase().includes(q)
    )
  }, [teachers, search])

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-success" role="status"></div>
      </div>
    )
  }

  return (
    <div className="container py-5 fade-in-up">
      <BackToDashboardButton onClick={handleBack} />

      <div className="d-flex justify-content-between align-items-center mb-5">
        <h1 className="fw-bold text-dark">
          <i className="bi bi-person-badge-fill text-success me-3"></i>
          Teacher Management
        </h1>
        <button className="btn btn-success text-white shadow-sm hover-glow px-4 rounded-pill" onClick={openModal}>
          <i className="bi bi-person-plus-fill me-2"></i>Add Teacher
        </button>
      </div>

      <AlertMessage message={message} onClose={() => setMessage({ type: '', text: '' })} />

      {fetchError ? (
        <div className="glass-panel p-5 text-center">
          <i className="bi bi-exclamation-triangle-fill text-danger fs-1 d-block mb-3 opacity-75"></i>
          <p className="text-muted mb-0">Couldn't load teachers. Please check your connection and try again.</p>
        </div>
      ) : (
        <div className="glass-panel p-4">
          <div className="input-group mb-3" style={{ maxWidth: '360px' }}>
            <span className="input-group-text bg-white">
              <i className="bi bi-search"></i>
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Search by name, subject, email or phone"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search teachers by name, subject, email or phone"
            />
            {search && (
              <button
                className="btn btn-outline-secondary"
                type="button"
                onClick={() => setSearch('')}
                title="Clear search"
              >
                <i className="bi bi-x-lg"></i>
              </button>
            )}
          </div>
          {search && (
            <div className="small text-muted mb-2">
              Showing {filteredTeachers.length} of {teachers.length} teachers
            </div>
          )}
          <div className="table-responsive">
            <table className="table modern-table mb-0">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Subject</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTeachers.length > 0 ? (
                  filteredTeachers.map((teacher) => (
                    <tr key={teacher.teacherId}>
                      <td className="fw-medium">{teacher.username}</td>
                      <td><span className="badge bg-light text-success border border-success-subtle px-3">{teacher.subject}</span></td>
                      <td>{teacher.email || <span className="text-muted small">N/A</span>}</td>
                      <td>{teacher.phone || <span className="text-muted small">N/A</span>}</td>
                      <td className="text-end">
                        <button
                          className="btn btn-sm btn-outline-warning border-0 me-2"
                          onClick={() => handleEdit(teacher.teacherId)}
                          title="Edit"
                        >
                          <i className="bi bi-pencil-square fs-5"></i>
                        </button>
                        <button
                          className="btn btn-sm btn-outline-danger border-0"
                          onClick={() => handleDeleteClick(teacher)}
                          title="Delete"
                        >
                          <i className="bi bi-trash3-fill fs-5"></i>
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center py-5 text-muted">
                      <i className="bi bi-person-workspace fs-1 d-block mb-3 opacity-25"></i>
                      {teachers.length === 0 ? 'No teachers registered yet' : 'No teachers match your search'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pending Invites */}
      {!loadingInvites && pendingInvites.length > 0 && (
        <div className="glass-panel p-4 mt-4">
          <h5 className="fw-bold mb-3">
            <i className="bi bi-envelope-paper-fill text-warning me-2"></i>
            Pending Invites
          </h5>
          <div className="table-responsive">
            <table className="table modern-table mb-0">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Subject</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingInvites.map((invite) => (
                  <tr key={invite.inviteId}>
                    <td>{invite.email}</td>
                    <td>{invite.phone || <span className="text-muted small">N/A</span>}</td>
                    <td><span className="badge bg-light text-success border border-success-subtle px-3">{invite.subject}</span></td>
                    <td className="text-end">
                      <button
                        className="btn btn-sm btn-outline-primary rounded-pill"
                        onClick={() => handleReissueClick(invite)}
                        title="Reissue Invite"
                      >
                        <i className="bi bi-arrow-repeat me-1"></i>Reissue Invite
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reissue Invite Confirmation Modal */}
      {showReissueModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)' }}>
          <div className="modal-dialog modal-sm modal-dialog-centered">
            <div className="modal-content glass-modal border-0 shadow-lg text-center p-4">
              <div className="modal-body">
                <i className="bi bi-arrow-repeat text-primary display-4 mb-3 d-block"></i>
                <h4 className="fw-bold mb-2">Reissue Invite?</h4>
                <p className="text-muted mb-4">
                  This will invalidate the previous invite code for{' '}
                  <span className="fw-semibold text-dark">{inviteToReissue?.email}</span> and email a new one.
                </p>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-light flex-grow-1 rounded-pill"
                    onClick={() => setShowReissueModal(false)}
                    disabled={reissuing}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary flex-grow-1 rounded-pill shadow-sm"
                    onClick={confirmReissue}
                    disabled={reissuing}
                  >
                    {reissuing ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Sending...
                      </>
                    ) : (
                      'Yes, Reissue'
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Modal */}
      {showModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content glass-modal border-0 shadow-lg">
              <div className="modal-header border-0 pb-0">
                <h5 className="modal-title fw-bold">
                  <i className="bi bi-person-badge-fill text-success me-2"></i>
                  {editingTeacher ? 'Edit Teacher Details' : 'Invite New Teacher'}
                </h5>
                <button type="button" className="btn-close" onClick={closeModal}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body p-4">
                  {!editingTeacher && (
                    <p className="small text-muted mb-3">
                      An invite code will be emailed to the teacher. They'll use it to set their own username and password.
                    </p>
                  )}
                  {editingTeacher && (
                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <RequiredLabel htmlFor="teacher-username" className="form-label small text-muted text-uppercase fw-bold" required>Username</RequiredLabel>
                        <input
                          id="teacher-username"
                          type="text"
                          className="form-control border-0 bg-light"
                          value={formData.username}
                          onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                          required
                          placeholder="Enter full name"
                        />
                      </div>
                      <div className="col-md-6 mb-3">
                        <RequiredLabel htmlFor="teacher-password" className="form-label small text-muted text-uppercase fw-bold">
                          Password (Optional)
                        </RequiredLabel>
                        <input
                          id="teacher-password"
                          type="password"
                          className="form-control border-0 bg-light"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          placeholder="Keep current if blank"
                        />
                      </div>
                    </div>
                  )}
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <RequiredLabel htmlFor="teacher-email" className="form-label small text-muted text-uppercase fw-bold" required={!editingTeacher}>
                        Email
                      </RequiredLabel>
                      <input
                        id="teacher-email"
                        type="email"
                        className="form-control border-0 bg-light"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="Enter email address"
                        required={!editingTeacher}
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <RequiredLabel htmlFor="teacher-phone" className="form-label small text-muted text-uppercase fw-bold" required={!editingTeacher}>
                        Phone
                      </RequiredLabel>
                      <input
                        id="teacher-phone"
                        type="tel"
                        className="form-control border-0 bg-light"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="Enter phone number"
                        pattern={editingTeacher ? PHONE_HTML_PATTERN_OPTIONAL : PHONE_HTML_PATTERN}
                        maxLength={13}
                        title="Enter a valid Indian phone number, e.g. 9876543210 or +919876543210"
                        required={!editingTeacher}
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <RequiredLabel htmlFor="teacher-subject" className="form-label small text-muted text-uppercase fw-bold" required={!editingTeacher}>Subject Specialization</RequiredLabel>
                    <input
                      id="teacher-subject"
                      type="text"
                      className="form-control border-0 bg-light"
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder="Enter subject"
                      required={!editingTeacher}
                    />
                  </div>
                </div>
                <div className="modal-footer border-0 pt-0">
                  <button type="button" className="btn btn-link text-muted text-decoration-none" onClick={closeModal} disabled={submitting}>Cancel</button>
                  <button type="submit" className="btn btn-success px-4 rounded-pill shadow-sm" disabled={submitting}>
                    {submitting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        {editingTeacher ? 'Updating...' : 'Sending...'}
                      </>
                    ) : (
                      editingTeacher ? 'Update Profile' : 'Send Invite'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)' }}>
          <div className="modal-dialog modal-sm modal-dialog-centered">
            <div className="modal-content glass-modal border-0 shadow-lg text-center p-4">
              <div className="modal-body">
                <i className="bi bi-person-x-fill text-danger display-4 mb-3 d-block"></i>
                <h4 className="fw-bold mb-2">Remove Teacher?</h4>
                <p className="text-muted mb-4">
                  Are you sure you want to delete{' '}
                  <span className="fw-semibold text-dark">{teacherToDelete?.username}</span>'s profile?
                  This cannot be undone.
                </p>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-light flex-grow-1 rounded-pill"
                    onClick={() => setShowDeleteModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger flex-grow-1 rounded-pill shadow-sm"
                    onClick={confirmDelete}
                  >
                    Yes, Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AdminManageTeachers

