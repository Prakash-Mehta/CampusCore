import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Header = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [showMyFeatures, setShowMyFeatures] = useState(false)

  const isStudent = user && user.role === 'Student'
  const isTeacher = user && user.role === 'Teacher'
  const isAdmin = user && user.role === 'Admin'

  const handleLogout = () => {
    setShowMyFeatures(false)
    logout()
    navigate('/login')
  }

  const getDashboardLink = () => {
    if (!user) return null
    switch (user.role) {
      case 'Admin':
        return '/admin/dashboard'
      case 'Teacher':
        return '/teacher/dashboard'
      case 'Student':
        return '/student/dashboard'
      default:
        return null
    }
  }

  const goHome = () => {
    setShowMyFeatures(false)
    navigate('/')
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-dark cc-navbar">
      <div className="container">
        <Link className="cc-brand" to="/" onClick={() => setShowMyFeatures(false)}>
          <span className="cc-brand-mark">
            <i className="bi bi-mortarboard-fill"></i>
          </span>
          CampusCore
        </Link>
        <button
          className="navbar-toggler border-0"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
          aria-controls="navbarNav"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav me-auto">
            {user && showMyFeatures ? (
              <>
                <li className="nav-item">
                  <button type="button" className="btn nav-link nav-link-modern" onClick={goHome}>
                    <i className="bi bi-house-fill me-2"></i>Home
                  </button>
                </li>
                {isStudent && (
                  <>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to={getDashboardLink()}>
                        <i className="bi bi-speedometer2 me-2"></i>Dashboard
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to="/student/academic-records">
                        <i className="bi bi-journal-bookmark-fill me-2"></i>Academic Records
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to={`/student/profile/${user.studentId}`}>
                        <i className="bi bi-person-badge me-2"></i>Profile
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to="/fees">
                        <i className="bi bi-cash-coin me-2"></i>Fees
                      </Link>
                    </li>
                  </>
                )}
                {isTeacher && (
                  <>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to={getDashboardLink()}>
                        <i className="bi bi-speedometer2 me-2"></i>Dashboard
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to="/attendance">
                        <i className="bi bi-calendar-check me-2"></i>Attendance
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to="/results">
                        <i className="bi bi-graph-up me-2"></i>Results
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to={`/teacher/profile/${user.teacherId}`}>
                        <i className="bi bi-person-badge me-2"></i>Profile
                      </Link>
                    </li>
                  </>
                )}
                {isAdmin && (
                  <>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to={getDashboardLink()}>
                        <i className="bi bi-speedometer2 me-2"></i>Dashboard
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to="/admin/students">
                        <i className="bi bi-people-fill me-2"></i>Manage Students
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to="/admin/teachers">
                        <i className="bi bi-person-workspace me-2"></i>Manage Teachers
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to="/admin/admissions">
                        <i className="bi bi-clipboard-check me-2"></i>Manage Admissions
                      </Link>
                    </li>
                    <li className="nav-item">
                      <Link className="nav-link nav-link-modern" to="/fees">
                        <i className="bi bi-cash-coin me-2"></i>Fees
                      </Link>
                    </li>
                  </>
                )}
                <li className="nav-item">
                  <button type="button" className="btn nav-link nav-link-modern" onClick={handleLogout}>
                    <i className="bi bi-box-arrow-right me-2"></i>Logout
                  </button>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item">
                  <Link className="nav-link nav-link-modern" to="/">
                    <i className="bi bi-house-fill me-2"></i>Home
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link nav-link-modern" to="/about">
                    <i className="bi bi-info-circle-fill me-2"></i>About
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link nav-link-modern" to="/contact">
                    <i className="bi bi-envelope-fill me-2"></i>Contact
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link nav-link-modern" to="/admission">
                    <i className="bi bi-file-earmark-person me-2"></i>Admission
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link nav-link-modern" to="/admission/status">
                    <i className="bi bi-search me-2"></i>Status
                  </Link>
                </li>
              </>
            )}
          </ul>
          <ul className="navbar-nav">
            {user ? (
              <li className="nav-item">
                <button
                  type="button"
                  className="nav-link user-dropdown btn"
                  onClick={() => setShowMyFeatures(true)}
                >
                  <span className="user-avatar">
                    <i className="bi bi-person-circle"></i>
                  </span>
                  <span className="user-info">
                    <span className="user-name">{user.username}</span>
                    <small className="user-role">{user.role}</small>
                  </span>
                </button>
              </li>
            ) : (
              <>
                <li className="nav-item">
                  <Link className="nav-link register-btn" to="/register">
                    <i className="bi bi-person-plus-fill me-2"></i>Register
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="nav-link login-btn" to="/login">
                    <i className="bi bi-box-arrow-in-right me-2"></i>Login
                  </Link>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  )
}

export default Header
