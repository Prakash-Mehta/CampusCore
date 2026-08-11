import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import BackToDashboardButton from '../components/BackToDashboardButton'
import '../styles/admin-dashboard.css'

const AdminManageStudents = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    fetchStudents()
  }, [])

  const handleBack = () => {
    navigate(-1)
  }

  const fetchStudents = async () => {
    setLoading(true)
    try {
      const response = await api.get('/user/students')
      setStudents(response.data.data)
      setMessage({ type: '', text: '' })
    } catch (error) {
      console.error('Error fetching students:', error)
      setMessage({ type: 'danger', text: 'Failed to load students' })
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    )
  }

  return (
    <div className="admin-dashboard container py-5 fade-in-up">
      <BackToDashboardButton onClick={handleBack} />

      <div className="d-flex justify-content-between align-items-center mb-5">
        <h1 className="fw-bold text-dark">
          <i className="bi bi-people-fill text-primary me-3"></i>
          Student Management
        </h1>
      </div>

      {message.text && (
        <div className={`alert alert-${message.type} ad-error-state mb-4`} role="alert">
          <i className={`bi ${message.type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'} fs-4`}></i>
          <span className="flex-grow-1">{message.text}</span>
          {message.type === 'danger' && (
            <button className="btn btn-sm btn-danger" onClick={fetchStudents}>
              <i className="bi bi-arrow-clockwise me-1"></i>Retry
            </button>
          )}
          <button type="button" className="btn-close" onClick={() => setMessage({ type: '', text: '' })}></button>
        </div>
      )}

      <div className="card ad-list-card shadow-sm">
        <div className="table-responsive ad-table-scroll">
          <table className="table table-hover ad-table">
            <thead>
              <tr>
                <th>Roll No</th>
                <th>Name</th>
                <th>Class</th>
                <th>Email</th>
                <th>Phone</th>
              </tr>
            </thead>
            <tbody>
              {students.length > 0 ? (
                students.map((student) => (
                  <tr key={student.studentId}>
                    <td><span className="badge bg-light text-dark fw-bold">{student.rollNo}</span></td>
                    <td className="fw-medium">{student.username}</td>
                    <td>{student.className}</td>
                    <td>{student.email || <span className="text-muted small">N/A</span>}</td>
                    <td>{student.phone || <span className="text-muted small">N/A</span>}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="5" className="p-0">
                    <div className="ad-empty-state">
                      <i className="bi bi-people"></i>
                      <span>No students enrolled yet</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default AdminManageStudents
