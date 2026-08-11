import { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import '../styles/admin-dashboard.css'

// Admin Dashboard: a read-only overview built entirely from data already
// owned by the Student and Teacher services (via their existing /user/*
// endpoints). No new backend endpoints or business logic were added - this
// mirrors the same aggregate-on-the-frontend pattern already used by the
// Teacher and Student dashboards.
// Shared search box for the Students/Teachers directories below - same
// input-group + clear-button markup in both, only label/value/setter differ.
// Local to this file; not a new feature, just removes the duplicate JSX.
const DirectorySearch = ({ value, onChange, placeholder, ariaLabel }) => (
  <div className="input-group ad-search">
    <span className="input-group-text bg-white">
      <i className="bi bi-search"></i>
    </span>
    <input
      type="text"
      className="form-control"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel}
    />
    {value && (
      <button
        className="btn btn-outline-secondary"
        type="button"
        onClick={() => onChange('')}
        title="Clear search"
      >
        <i className="bi bi-x-lg"></i>
      </button>
    )}
  </div>
)

const AdminDashboard = () => {
  const { user } = useAuth()
  const [students, setStudents] = useState([])
  const [teachers, setTeachers] = useState([])
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [classesError, setClassesError] = useState(false)

  const [studentSearch, setStudentSearch] = useState('')
  const [studentClassFilter, setStudentClassFilter] = useState('')
  const [teacherSearch, setTeacherSearch] = useState('')

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    setError(false)
    try {
      const [studentsRes, teachersRes] = await Promise.all([
        api.get('/user/students'),
        api.get('/user/teachers')
      ])
      setStudents(studentsRes.data.data)
      setTeachers(teachersRes.data.data)

      // Classes only power the optional class filter below; if this call
      // fails the dashboard still works fully via name/roll/email search,
      // so it's fetched separately rather than failing the whole page.
      try {
        const classesRes = await api.get('/user/classes')
        setClasses(classesRes.data.data)
        setClassesError(false)
      } catch (classError) {
        console.error('Error fetching classes:', classError)
        setClassesError(true)
      }
    } catch (fetchError) {
      console.error('Error fetching dashboard data:', fetchError)
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  const filteredStudents = useMemo(() => {
    let list = students
    if (studentClassFilter) {
      list = list.filter((s) => s.className === studentClassFilter)
    }
    if (studentSearch.trim()) {
      const q = studentSearch.trim().toLowerCase()
      list = list.filter(
        (s) =>
          s.username?.toLowerCase().includes(q) ||
          s.rollNo?.toLowerCase().includes(q) ||
          s.email?.toLowerCase().includes(q)
      )
    }
    return [...list].sort((a, b) =>
      (a.rollNo || '').localeCompare(b.rollNo || '', undefined, { numeric: true })
    )
  }, [students, studentSearch, studentClassFilter])

  const filteredTeachers = useMemo(() => {
    let list = teachers
    if (teacherSearch.trim()) {
      const q = teacherSearch.trim().toLowerCase()
      list = list.filter(
        (t) =>
          t.username?.toLowerCase().includes(q) ||
          t.subject?.toLowerCase().includes(q) ||
          t.email?.toLowerCase().includes(q)
      )
    }
    return [...list].sort((a, b) => (a.username || '').localeCompare(b.username || ''))
  }, [teachers, teacherSearch])

  if (loading) {
    return <LoadingSpinner />
  }

  if (error) {
    return (
      <div className="admin-dashboard container py-4">
        <div className="alert alert-danger ad-error-state" role="alert">
          <i className="bi bi-exclamation-triangle-fill fs-4"></i>
          <span className="flex-grow-1">
            We couldn't load the dashboard data. Please check your connection and try again.
          </span>
          <button className="btn btn-sm btn-danger" onClick={fetchData}>
            <i className="bi bi-arrow-clockwise me-1"></i>Retry
          </button>
        </div>
      </div>
    )
  }

  const summaryCards = [
    { icon: 'bi-people-fill', color: 'primary', value: students.length, label: 'Total Students' },
    { icon: 'bi-person-badge-fill', color: 'success', value: teachers.length, label: 'Total Teachers' },
    { icon: 'bi-building', color: 'info', value: classes.length, label: 'Total Classes' }
  ]

  return (
    <div className="admin-dashboard container py-4 fade-in-up">
      {/* Section 1: Welcome header */}
      <div className="ad-header">
        <div className="ad-eyebrow">Admin Dashboard</div>
        <div className="ad-header-row">
          <div>
            <h1 className="ad-title">Welcome back, {user?.username}</h1>
            <p className="ad-subtitle mb-0">Here's an overview of your school today.</p>
          </div>
        </div>
      </div>

      {/* Non-blocking notice: classes failed to load. Students/Teachers data
          and the rest of the dashboard remain fully usable; this only flags
          that the class filter/count may be incomplete. */}
      {classesError && (
        <div className="alert alert-warning ad-error-state py-2 px-3 mb-3" role="alert">
          <i className="bi bi-exclamation-triangle-fill"></i>
          <span className="flex-grow-1 small">
            Class information couldn't be loaded. Student and teacher data is unaffected.
          </span>
        </div>
      )}

      {/* Section 2: Summary cards (existing data only) */}
      <div className="row g-3 ad-section">
        {summaryCards.map((s) => (
          <div className="col-6 col-lg-4" key={s.label}>
            <div className="card ad-stat-card shadow-sm">
              <div className="card-body">
                <div className={`ad-stat-icon-wrap bg-${s.color} bg-opacity-10 text-${s.color}`}>
                  <i className={`bi ${s.icon}`}></i>
                </div>
                <div>
                  <div className="ad-stat-value">{s.value}</div>
                  <div className="ad-stat-label">{s.label}</div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Section 3: Quick Actions - navigation into existing admin features.
          Only presentation changes here; none of these modules' pages,
          routes or logic were modified. */}
      <section className="ad-section">
        <h2 className="ad-section-title">Quick Actions</h2>
        <div className="row g-3">
          <div className="col-6 col-lg-4">
            <Link to="/admin/students" className="ad-quick-action">
              <i className="bi bi-people-fill text-primary"></i>
              <span>Manage Students</span>
              <span className="ad-quick-sub">{students.length} enrolled</span>
            </Link>
          </div>
          <div className="col-6 col-lg-4">
            <Link to="/admin/teachers" className="ad-quick-action">
              <i className="bi bi-person-badge-fill text-success"></i>
              <span>Manage Teachers</span>
              <span className="ad-quick-sub">{teachers.length} on staff</span>
            </Link>
          </div>
          <div className="col-12 col-lg-4">
            <Link to="/admin/admissions" className="ad-quick-action">
              <i className="bi bi-file-earmark-person text-info"></i>
              <span>Admission Applications</span>
              <span className="ad-quick-sub">Review submissions</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Section 4: Students directory - existing functionality (same
          /user/students data), with search + class filter added on top of
          the data already being fetched. */}
      <section className="ad-section" id="ad-students">
        <div className="ad-section-header-row">
          <h2 className="ad-section-title mb-0">Students</h2>
          <Link to="/admin/students" className="btn btn-sm btn-outline-primary">
            Manage<i className="bi bi-arrow-right ms-1"></i>
          </Link>
        </div>
        <div className="card ad-list-card shadow-sm">
          <div className="ad-list-toolbar">
            <DirectorySearch
              value={studentSearch}
              onChange={setStudentSearch}
              placeholder="Search by name, roll number or email"
              ariaLabel="Search students by name, roll number or email"
            />
            {classes.length > 0 && (
              <select
                className="form-select ad-class-filter"
                value={studentClassFilter}
                onChange={(e) => setStudentClassFilter(e.target.value)}
                aria-label="Filter students by class"
              >
                <option value="">All Classes</option>
                {classes.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            )}
          </div>

          {(studentSearch || studentClassFilter) && (
            <div className="ad-result-count">
              Showing {filteredStudents.length} of {students.length} students
            </div>
          )}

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
                {filteredStudents.length > 0 ? (
                  filteredStudents.map((student) => (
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
                        <span>
                          {students.length === 0 ? 'No students enrolled yet' : 'No students match your search'}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 5: Teachers directory - existing functionality (same
          /user/teachers data), with search added on top of the data
          already being fetched. */}
      <section className="ad-section mb-0" id="ad-teachers">
        <div className="ad-section-header-row">
          <h2 className="ad-section-title mb-0">Teachers</h2>
          <Link to="/admin/teachers" className="btn btn-sm btn-outline-success">
            Manage<i className="bi bi-arrow-right ms-1"></i>
          </Link>
        </div>
        <div className="card ad-list-card shadow-sm">
          <div className="ad-list-toolbar">
            <DirectorySearch
              value={teacherSearch}
              onChange={setTeacherSearch}
              placeholder="Search by name, subject or email"
              ariaLabel="Search teachers by name, subject or email"
            />
          </div>

          {teacherSearch && (
            <div className="ad-result-count">
              Showing {filteredTeachers.length} of {teachers.length} teachers
            </div>
          )}

          <div className="table-responsive ad-table-scroll">
            <table className="table table-hover ad-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Subject</th>
                  <th>Email</th>
                  <th>Phone</th>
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
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="4" className="p-0">
                      <div className="ad-empty-state">
                        <i className="bi bi-person-workspace"></i>
                        <span>
                          {teachers.length === 0 ? 'No teachers registered yet' : 'No teachers match your search'}
                        </span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}

export default AdminDashboard
