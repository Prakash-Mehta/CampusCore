import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import '../styles/student-dashboard.css'

const StudentDashboard = () => {
  const { user } = useAuth()
  const [stats, setStats] = useState({
    totalDays: 0,
    presentDays: 0,
    absentDays: 0,
    attendancePercentage: 0,
    pendingFees: 0
  })
  const [loading, setLoading] = useState(true)
  const [notifications, setNotifications] = useState([])
  const [dataError, setDataError] = useState('')

  useEffect(() => {
    if (user?.studentId) {
      fetchData()
      fetchNotifications()
    }
  }, [user])

  const fetchData = async () => {
    setDataError('')
    try {
      const [attendanceRes, feesRes] = await Promise.all([
        api.get(`/attendance/student/${user.studentId}`),
        api.get(`/studentmanagement/fee/student/${user.studentId}`)
      ])

      // Ensure data is an array, default to empty array if not
      const attendanceData = Array.isArray(attendanceRes.data.data) ? attendanceRes.data.data : []
      const feesData = Array.isArray(feesRes.data.data) ? feesRes.data.data : []

      const presentDays = attendanceData.filter(a => a.status === 'Present').length
      const absentDays = attendanceData.filter(a => a.status === 'Absent').length
      const totalDays = attendanceData.length
      const percentage = totalDays > 0 ? ((presentDays / totalDays) * 100).toFixed(1) : 0

      // Pending fees: simple aggregation over existing Fee data (same
      // "not Paid" definition already used by the Fee module) - no fee
      // business logic is duplicated here.
      // Sum in paise (integer cents) to avoid binary floating-point drift
      // across multiple fee rows; converted back to rupees for display.
      const pendingFees = feesData
        .filter(f => f.status !== 'Paid')
        .reduce((sum, f) => sum + Math.round(Number(f.amount || 0) * 100), 0) / 100

      setStats({
        totalDays,
        presentDays,
        absentDays,
        attendancePercentage: percentage,
        pendingFees
      })
    } catch (error) {
      console.error('Error fetching data:', error)
      setDataError(error.response?.data?.message || 'Failed to load dashboard data. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const fetchNotifications = async () => {
    try {
      const res = await api.get(`/notifications/unread/${user.userId}`)
      setNotifications(Array.isArray(res.data.data) ? res.data.data : [])
    } catch (error) {
      console.error('Error fetching notifications:', error)
      setDataError(error.response?.data?.message || 'Failed to load notifications. Please try again.')
    }
  }

  const markAsRead = async (id) => {
    try {
      await api.put(`/notifications/read/${id}`)
      setNotifications(notifications.filter(n => n.notificationId !== id))
    } catch (error) {
      console.error('Error marking notification as read:', error)
    }
  }

  if (loading) {
    return <LoadingSpinner />
  }

  const summaryCards = [
    { icon: 'bi-percent', color: 'primary', value: `${stats.attendancePercentage}%`, label: 'Attendance' },
    { icon: 'bi-check-circle', color: 'success', value: stats.presentDays, label: 'Present Days' },
    { icon: 'bi-x-circle', color: 'danger', value: stats.absentDays, label: 'Absent Days' },
    { icon: 'bi-calendar3', color: 'info', value: stats.totalDays, label: 'Total Days' }
  ]

  return (
    <div className="student-dashboard container py-4">
      {/* Section 1: Welcome header + overall summary */}
      <div className="sd-header">
        <div className="sd-eyebrow">Student Dashboard</div>
        <h1 className="sd-title">Welcome back, {user?.username}</h1>
        <p className="sd-subtitle mb-0">Here's a quick look at your academic status.</p>
      </div>

      {dataError && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {dataError}
          <button type="button" className="btn-close" onClick={() => setDataError('')}></button>
        </div>
      )}

      <div className="row g-3 sd-section">
        {summaryCards.map((s) => (
          <div className="col-6 col-lg-3" key={s.label}>
            <div className="card sd-stat-card shadow-sm">
              <div className="card-body">
                <div className={`sd-stat-icon-wrap bg-${s.color} bg-opacity-10 text-${s.color}`}>
                  <i className={`bi ${s.icon}`}></i>
                </div>
                <div>
                  <div className="sd-stat-value">{s.value}</div>
                  <div className="sd-stat-label">{s.label}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Section 2: Quick Actions */}
      <section className="sd-section">
        <h2 className="sd-section-title">Quick Actions</h2>
        <div className="row g-3">
          <div className="col-6 col-lg-3">
            <Link to={`/student/profile/${user?.studentId}`} className="sd-quick-action">
              <i className="bi bi-person-badge text-primary"></i>
              <span>Profile</span>
            </Link>
          </div>
          <div className="col-6 col-lg-3">
            <Link to="/student/attendance" className="sd-quick-action">
              <i className="bi bi-calendar-check text-info"></i>
              <span>Attendance</span>
            </Link>
          </div>
          <div className="col-6 col-lg-3">
            <Link to="/student/results" className="sd-quick-action">
              <i className="bi bi-graph-up text-success"></i>
              <span>Results</span>
            </Link>
          </div>
          <div className="col-6 col-lg-3">
            <Link to="/fees" className="sd-quick-action">
              <i className="bi bi-cash-coin text-warning"></i>
              <span>Fees</span>
              <span className="sd-quick-sub">
                {stats.pendingFees > 0 ? `₹${stats.pendingFees.toFixed(2)} Pending` : 'All Clear'}
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* Section 3: Recent Notifications */}
      <section className="sd-section mb-0">
        <h2 className="sd-section-title">
          Recent Notifications
          {notifications.length > 0 && (
            <span className="badge bg-danger rounded-pill sd-notif-count">{notifications.length}</span>
          )}
        </h2>
        <div className="card sd-notif-card shadow-sm">
          {notifications.length > 0 ? (
            <div className="list-group list-group-flush">
              {notifications.map((n) => (
                <div key={n.notificationId} className="list-group-item sd-notif-item">
                  <div>
                    <span className="badge bg-danger sd-notif-type">{n.type}</span>
                    <span className="sd-notif-message">{n.message}</span>
                    <div className="sd-notif-time">{new Date(n.createdAt).toLocaleString()}</div>
                  </div>
                  <button
                    className="btn btn-sm btn-outline-secondary"
                    onClick={() => markAsRead(n.notificationId)}
                    title="Mark as read"
                  >
                    <i className="bi bi-check2"></i>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="sd-empty-state">
              <i className="bi bi-bell-slash"></i>
              <span>No new notifications</span>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default StudentDashboard
