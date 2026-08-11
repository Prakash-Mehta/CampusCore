import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import '../styles/teacher-dashboard.css'

// Teacher Dashboard: a read-only aggregation of data already owned by the
// Student, Attendance and Result services (via their existing endpoints).
// No new backend endpoints/business logic were added for this - the same
// aggregate-on-the-frontend pattern already used by StudentDashboard and
// AdminDashboard.
const TeacherDashboard = () => {
  const { user } = useAuth()
  const [students, setStudents] = useState([])
  const [classes, setClasses] = useState([])
  const [attendance, setAttendance] = useState([])
  const [results, setResults] = useState([])
  const [subject, setSubject] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  // True only when this viewer is an Admin previewing the dashboard and the
  // Teacher-only endpoints below were blocked as designed (403). This is not
  // an error - it's expected, so it gets its own informational banner instead
  // of reusing the genuine-error banner.
  const [teacherDataRestricted, setTeacherDataRestricted] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    setError(null)

    // Teacher's own subject comes from the existing profile endpoint - only
    // callable when we actually have a teacherId (an Admin viewing this page
    // has none, so skip it rather than requesting with an undefined id).
    const profileCall = user?.teacherId
      ? api.get(`/teachermanagement/profile/${user.teacherId}`)
      : Promise.resolve(null)

    // Each call is independent (allSettled) so that one endpoint being
    // unavailable to the current viewer (e.g. an Admin previewing this page -
    // /attendance/all and /result/all are Teacher-only) doesn't blank out the
    // rest of the dashboard.
    const [studentsRes, classesRes, attendanceRes, resultsRes, profileRes] =
      await Promise.allSettled([
        api.get('/user/students'),
        api.get('/user/classes'),
        api.get('/attendance/all'),
        api.get('/result/all'),
        profileCall
      ])

    if (studentsRes.status === 'fulfilled') setStudents(studentsRes.value.data.data)
    if (classesRes.status === 'fulfilled') setClasses(classesRes.value.data.data)
    if (attendanceRes.status === 'fulfilled') setAttendance(attendanceRes.value.data.data)
    if (resultsRes.status === 'fulfilled') setResults(resultsRes.value.data.data)
    if (profileRes.status === 'fulfilled' && profileRes.value) {
      setSubject(profileRes.value.data?.data?.teacher?.subject || '')
    }

    // /attendance/all and /result/all are Teacher-only by design (backend
    // still enforces this - see AttendanceController/ResultController
    // @PreAuthorize("hasRole('Teacher')")). When an Admin previews this page,
    // a 403 from these two specifically is expected, not a bug, so it's
    // tracked separately from genuine failures instead of being suppressed.
    const isAdminPreview = user?.role === 'Admin'
    const settledCalls = [
      { res: studentsRes, teacherOnly: false },
      { res: classesRes, teacherOnly: false },
      { res: attendanceRes, teacherOnly: true },
      { res: resultsRes, teacherOnly: true }
    ]

    let firstFailureMessage = null
    let hasGenuineFailure = false
    let teacherOnlyBlocked = false

    settledCalls.forEach(({ res, teacherOnly }) => {
      if (res.status !== 'rejected') return
      console.error('Error fetching dashboard data:', res.reason)

      const status = res.reason?.response?.status
      if (isAdminPreview && teacherOnly && status === 403) {
        teacherOnlyBlocked = true
        return
      }

      hasGenuineFailure = true
      if (!firstFailureMessage) {
        firstFailureMessage = res.reason?.response?.data?.message || null
      }
    })

    if (firstFailureMessage) {
      setError(firstFailureMessage)
    } else if (hasGenuineFailure) {
      setError('Unable to load dashboard data.')
    }
    setTeacherDataRestricted(teacherOnlyBlocked)

    setLoading(false)
  }

  if (loading) {
    return <LoadingSpinner />
  }

  const todayStr = new Date().toISOString().split('T')[0]

  // Per-class attendance completeness for today, built from data already on
  // hand (students + attendance) - no extra requests per class.
  const classSummaries = classes.map((className) => {
    const classStudents = students.filter((s) => s.className === className)
    const markedToday = attendance.filter(
      (a) => a.className === className && a.date === todayStr
    )
    return {
      className,
      studentCount: classStudents.length,
      markedCount: markedToday.length,
      pending: classStudents.length > 0 && markedToday.length < classStudents.length
    }
  })
  const pendingClasses = classSummaries.filter((c) => c.pending)

  const recentAttendance = [...attendance]
    .sort((a, b) => {
      const dateCompare = (b.date || '').localeCompare(a.date || '')
      return dateCompare !== 0 ? dateCompare : (b.attendanceId || 0) - (a.attendanceId || 0)
    })
    .slice(0, 5)

  const myResults = results.filter((r) => r.uploadedBy === user?.username)
  const myRecentResults = [...myResults]
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
    .slice(0, 5)

  // Section 2 summary cards - counts only, all derived from data already
  // fetched above (no extra requests, no new business logic).
  const summaryCards = [
    { icon: 'bi-building', color: 'primary', value: classes.length, label: 'Assigned Classes' },
    { icon: 'bi-people-fill', color: 'success', value: students.length, label: 'Students' },
    { icon: 'bi-calendar-check', color: 'info', value: attendance.length, label: 'Attendance Records' },
    { icon: 'bi-graph-up', color: 'warning', value: myResults.length, label: 'Results Managed' }
  ]

  return (
    <div className="teacher-dashboard container py-4">
      {/* Section 1: Welcome + teacher information */}
      <div className="td-header">
        <div className="td-eyebrow">Teacher Dashboard</div>
        <div className="td-header-row">
          <div>
            <h1 className="td-title">Welcome back, {user?.username}</h1>
            <p className="td-subtitle mb-0">
              {subject ? `${subject} Teacher` : "Here's what's happening in your classes today."}
            </p>
          </div>
          <Link to="/teacher/profile" className="btn btn-outline-primary btn-sm td-profile-link">
            <i className="bi bi-person-circle me-1"></i>View Profile
          </Link>
        </div>
      </div>

      {teacherDataRestricted && (
        <div className="alert alert-info d-flex align-items-center gap-2 td-section" role="alert">
          <i className="bi bi-info-circle-fill"></i>
          <span>
            This dashboard contains teacher-specific data (attendance records and results)
            that isn't available to administrators. Everything else below reflects live data.
          </span>
        </div>
      )}

      {error && (
        <div className="alert alert-danger d-flex align-items-center gap-2 td-section" role="alert">
          <i className="bi bi-exclamation-triangle-fill"></i>
          <span>{error}</span>
        </div>
      )}

      {/* Section 2: Summary cards (existing data only) */}
      <div className="row g-3 td-section">
        {summaryCards.map((s) => (
          <div className="col-6 col-lg-3" key={s.label}>
            <div className="card td-stat-card shadow-sm">
              <div className="card-body">
                <div className={`td-stat-icon-wrap bg-${s.color} bg-opacity-10 text-${s.color}`}>
                  <i className={`bi ${s.icon}`}></i>
                </div>
                <div>
                  <div className="td-stat-value">{s.value}</div>
                  <div className="td-stat-label">{s.label}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Section 3: Quick Actions */}
      <section className="td-section">
        <h2 className="td-section-title">Quick Actions</h2>
        <div className="row g-3">
          <div className="col-12 col-sm-4">
            <Link to="/attendance" className="td-quick-action">
              <i className="bi bi-calendar-check text-primary"></i>
              <span>Attendance</span>
              <span className="td-quick-sub">
                {pendingClasses.length > 0 ? `${pendingClasses.length} pending today` : 'All marked today'}
              </span>
            </Link>
          </div>
          <div className="col-12 col-sm-4">
            <Link to="/results" className="td-quick-action">
              <i className="bi bi-graph-up text-info"></i>
              <span>Results</span>
              <span className="td-quick-sub">{myResults.length} uploaded</span>
            </Link>
          </div>
          <div className="col-12 col-sm-4">
            <a href="#td-students" className="td-quick-action">
              <i className="bi bi-people-fill text-success"></i>
              <span>Students</span>
              <span className="td-quick-sub">{students.length} total</span>
            </a>
          </div>
        </div>
      </section>

      {/* Section 4: Recent Activity (existing data already available) */}
      <section className="td-section">
        <h2 className="td-section-title">Recent Activity</h2>
        <div className="row g-3">
          <div className="col-lg-6">
            <div className="card td-activity-card shadow-sm h-100">
              <div className="td-activity-header">
                <i className="bi bi-graph-up me-2"></i>My Recent Result Uploads
              </div>
              <div className="card-body p-0">
                {myRecentResults.length === 0 ? (
                  <div className="td-empty-state">
                    <i className="bi bi-clipboard-x"></i>
                    <span>No results uploaded yet</span>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-sm table-hover td-table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Subject</th>
                          <th>Marks</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {myRecentResults.map((r) => (
                          <tr key={r.resultId}>
                            <td>{r.studentName}</td>
                            <td>{r.subject}</td>
                            <td>
                              <span className="badge bg-info">{r.marks}/{r.maxMarks}</span>
                            </td>
                            <td>{r.date}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="card td-activity-card shadow-sm h-100">
              <div className="td-activity-header">
                <i className="bi bi-clock-history me-2"></i>Recent Attendance
              </div>
              <div className="card-body p-0">
                {recentAttendance.length === 0 ? (
                  <div className="td-empty-state">
                    <i className="bi bi-calendar-x"></i>
                    <span>No attendance records yet</span>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-sm table-hover td-table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Class</th>
                          <th>Date</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentAttendance.map((a) => (
                          <tr key={a.attendanceId}>
                            <td>{a.studentName}</td>
                            <td>{a.className}</td>
                            <td>{a.date}</td>
                            <td>
                              <span className={`badge ${a.status === 'Present' ? 'bg-success' : 'bg-danger'}`}>
                                {a.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Attendance follow-up - same pendingClasses logic the previous
            version showed, now a compact banner instead of a full card. */}
        {pendingClasses.length > 0 && (
          <div className="alert alert-warning td-followup d-flex flex-wrap align-items-center gap-2 mt-3 mb-0">
            <i className="bi bi-exclamation-circle"></i>
            <span className="flex-grow-1">
              Attendance still needed for: <strong>{pendingClasses.map((c) => c.className).join(', ')}</strong>
            </span>
            <Link to="/attendance" className="btn btn-sm btn-warning">
              Mark Now
            </Link>
          </div>
        )}
      </section>

      {/* Students directory - existing functionality, unchanged data source */}
      <section className="td-section mb-0" id="td-students">
        <h2 className="td-section-title">Students</h2>
        <div className="card td-activity-card shadow-sm">
          <div className="card-body p-0">
            {students.length === 0 ? (
              <div className="td-empty-state">
                <i className="bi bi-people"></i>
                <span>No students assigned.</span>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table table-hover td-table">
                  <thead>
                    <tr>
                      <th>Roll No</th>
                      <th>Name</th>
                      <th>Class</th>
                      <th>Email</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.map((student) => (
                      <tr key={student.studentId}>
                        <td>{student.rollNo}</td>
                        <td>{student.username}</td>
                        <td>{student.className}</td>
                        <td>{student.email || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

export default TeacherDashboard
