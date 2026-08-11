import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { getGradeColor } from '../utils/badgeUtils'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'

// (Total Obtained Marks / Total Maximum Marks) x 100 - a true weighted
// percentage. This is intentionally NOT an average of each subject's
// percentage, since that would misrepresent overall performance whenever
// subjects carry different maximum marks.
const calculateOverallPercentage = (resultsList) => {
  if (!resultsList || resultsList.length === 0) return 0
  const totalObtained = resultsList.reduce((sum, r) => sum + (Number(r.marks) || 0), 0)
  const totalMax = resultsList.reduce((sum, r) => sum + (Number(r.maxMarks) || 0), 0)
  return totalMax > 0 ? (totalObtained / totalMax) * 100 : 0
}

const AcademicRecords = () => {
  const { user } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const [activeTab, setActiveTab] = useState(() => {
    const tab = searchParams.get('tab')
    return tab === 'results' || tab === 'analytics' ? tab : 'attendance'
  })

  const [attendance, setAttendance] = useState([])
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)

  const [attendanceStats, setAttendanceStats] = useState({
    totalDays: 0,
    presentDays: 0,
    absentDays: 0,
    attendancePercentage: 0
  })

  const [resultStats, setResultStats] = useState({
    totalSubjects: 0,
    overallPercentage: 0,
    bestSubject: null,
    weakestSubject: null
  })

  const [downloadingReportCard, setDownloadingReportCard] = useState(false)
  const [reportCardError, setReportCardError] = useState('')
  const [dataError, setDataError] = useState('')

  useEffect(() => {
    if (user?.studentId) {
      fetchAcademicRecords()
    }
  }, [user])

  const fetchAcademicRecords = async () => {
    setLoading(true)
    setDataError('')
    try {
      const [attendanceRes, resultsRes] = await Promise.all([
        api.get(`/attendance/student/${user.studentId}`),
        api.get(`/result/student/${user.studentId}`)
      ])

      const attendanceData = Array.isArray(attendanceRes.data.data) ? attendanceRes.data.data : []
      const resultsData = Array.isArray(resultsRes.data.data) ? resultsRes.data.data : []

      setAttendance(attendanceData)
      setResults(resultsData)

      const presentDays = attendanceData.filter(a => a.status === 'Present').length
      const absentDays = attendanceData.filter(a => a.status === 'Absent').length
      const totalDays = attendanceData.length
      setAttendanceStats({
        totalDays,
        presentDays,
        absentDays,
        attendancePercentage: totalDays > 0 ? ((presentDays / totalDays) * 100).toFixed(1) : 0
      })

      if (resultsData.length > 0) {
        const best = resultsData.reduce((a, b) =>
          (parseFloat(a.percentage) || 0) >= (parseFloat(b.percentage) || 0) ? a : b
        )
        const weakest = resultsData.reduce((a, b) =>
          (parseFloat(a.percentage) || 0) <= (parseFloat(b.percentage) || 0) ? a : b
        )
        setResultStats({
          totalSubjects: resultsData.length,
          overallPercentage: calculateOverallPercentage(resultsData).toFixed(1),
          bestSubject: best,
          weakestSubject: weakest
        })
      } else {
        setResultStats({ totalSubjects: 0, overallPercentage: 0, bestSubject: null, weakestSubject: null })
      }
    } catch (error) {
      console.error('Error fetching academic records:', error)
      setDataError(error.response?.data?.message || 'Failed to load academic records. Please try again.')
      setAttendance([])
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  // Downloads the backend-generated Report Card PDF (Student Info, Academic
  // Info with the same weighted overall percentage as above, Attendance %,
  // and Fee Status). The PDF is generated fresh from live data on every
  // request - nothing here is cached or hardcoded.
  const downloadReportCard = async () => {
    if (!user?.studentId) return
    setReportCardError('')
    setDownloadingReportCard(true)
    try {
      const response = await api.get(`/studentmanagement/reportcard/${user.studentId}`, {
        responseType: 'blob',
        // PDF generation can take longer than a typical API call, so this
        // request alone gets a longer timeout; the global default is unchanged.
        timeout: 30000
      })
      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `ReportCard_${user.username || user.studentId}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (error) {
      let message = 'Failed to generate report card. Please try again.'
      if (error.response?.data instanceof Blob) {
        try {
          const text = await error.response.data.text()
          const parsed = JSON.parse(text)
          if (parsed?.message) message = parsed.message
        } catch {
          // Response wasn't JSON - keep the default message.
        }
      }
      setReportCardError(message)
    } finally {
      setDownloadingReportCard(false)
    }
  }

  const switchTab = (tab) => {
    setActiveTab(tab)
    if (tab === 'attendance') {
      setSearchParams({})
    } else {
      setSearchParams({ tab })
    }
  }

  const performanceBand = (pct) => {
    const p = parseFloat(pct) || 0
    if (p >= 75) return { color: 'bg-success', remark: 'Great job! Keep up the good work!' }
    if (p >= 60) return { color: 'bg-info', remark: 'Good progress — keep pushing for more.' }
    if (p >= 40) return { color: 'bg-warning', remark: 'Average — there is room to improve.' }
    return { color: 'bg-danger', remark: 'Needs improvement — consider extra support.' }
  }

  const resultsByYear = results.reduce((acc, r) => {
    const year = r.academicYear || 'Unspecified'
    if (!acc[year]) acc[year] = []
    acc[year].push(r)
    return acc
  }, {})
  const sortedYears = Object.keys(resultsByYear).sort().reverse()

  const yearAverage = (yearResults) => calculateOverallPercentage(yearResults).toFixed(1)

  // Subject-wise chart data: one bar per subject. A subject re-examined across
  // academic years (single Final Exam per year) keeps only its most recent
  // result so the chart shows current standing rather than stacking duplicates.
  const subjectChartData = Object.values(
    results.reduce((acc, r) => {
      const existing = acc[r.subject]
      if (!existing || new Date(r.date) > new Date(existing.date)) {
        acc[r.subject] = r
      }
      return acc
    }, {})
  ).map(r => ({
    subject: r.subject,
    marks: Number(r.marks) || 0,
    maxMarks: Number(r.maxMarks) || 0
  }))

  // Attendance trend: group existing attendance records by month, falling
  // back to weekly buckets when all records fall within a single month
  // (i.e. there isn't enough spread yet for a meaningful monthly trend).
  const buildAttendanceTrend = (records) => {
    if (records.length === 0) return { data: [], granularity: 'monthly' }

    const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const distinctMonths = new Set(records.map(a => monthKey(new Date(a.date))))
    const useMonthly = distinctMonths.size >= 2

    const buckets = {}
    records.forEach(a => {
      const d = new Date(a.date)
      let sortKey, label
      if (useMonthly) {
        sortKey = monthKey(d)
        label = d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
      } else {
        const weekStart = new Date(d)
        const dayOffset = (weekStart.getDay() + 6) % 7 // Monday-start week
        weekStart.setDate(weekStart.getDate() - dayOffset)
        sortKey = weekStart.toISOString().slice(0, 10)
        label = `Wk of ${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
      }
      if (!buckets[sortKey]) buckets[sortKey] = { sortKey, label, present: 0, total: 0 }
      buckets[sortKey].total += 1
      if (a.status === 'Present') buckets[sortKey].present += 1
    })

    const data = Object.values(buckets)
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .map(b => ({ label: b.label, percentage: parseFloat(((b.present / b.total) * 100).toFixed(1)) }))

    return { data, granularity: useMonthly ? 'monthly' : 'weekly' }
  }

  const attendanceTrend = buildAttendanceTrend(attendance)

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status"></div>
        <p className="mt-3">Loading academic records...</p>
      </div>
    )
  }

  const overallBand = performanceBand(resultStats.overallPercentage)

  return (
    <div className="container py-5">
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <Link to="/student/dashboard" className="btn btn-outline-secondary">
          <i className="bi bi-arrow-left me-2"></i>Back to Dashboard
        </Link>
        <h1 className="mb-0">
          <i className="bi bi-journal-bookmark-fill text-primary me-2"></i>
          Academic Records
        </h1>
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-primary"
            onClick={downloadReportCard}
            disabled={downloadingReportCard}
          >
            <i className="bi bi-file-earmark-pdf-fill me-2"></i>
            {downloadingReportCard ? 'Generating...' : 'Download Report Card'}
          </button>
          <span className="badge bg-primary fs-6">{user?.username}</span>
        </div>
      </div>

      {dataError && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {dataError}
          <button type="button" className="btn-close" onClick={() => setDataError('')}></button>
        </div>
      )}

      {reportCardError && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {reportCardError}
          <button type="button" className="btn-close" onClick={() => setReportCardError('')}></button>
        </div>
      )}

      {/* Tabs */}
      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'attendance' ? 'active' : ''}`}
            onClick={() => switchTab('attendance')}
          >
            <i className="bi bi-calendar-check me-2"></i>Attendance
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'results' ? 'active' : ''}`}
            onClick={() => switchTab('results')}
          >
            <i className="bi bi-graph-up me-2"></i>Results
          </button>
        </li>
        <li className="nav-item">
          <button
            type="button"
            className={`nav-link ${activeTab === 'analytics' ? 'active' : ''}`}
            onClick={() => switchTab('analytics')}
          >
            <i className="bi bi-graph-up-arrow me-2"></i>Analytics
          </button>
        </li>
      </ul>

      {activeTab === 'attendance' && (
        <>
          {/* Statistics Cards */}
          <div className="row g-4 mb-5">
            <div className="col-6 col-lg-3">
              <div className="card bg-primary text-white shadow">
                <div className="card-body text-center">
                  <i className="bi bi-calendar-week" style={{ fontSize: '48px', opacity: 0.7 }}></i>
                  <h4 className="mt-3">Total Days</h4>
                  <h2 className="display-4 fw-bold mb-0">{attendanceStats.totalDays}</h2>
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card bg-success text-white shadow">
                <div className="card-body text-center">
                  <i className="bi bi-check-circle" style={{ fontSize: '48px', opacity: 0.7 }}></i>
                  <h4 className="mt-3">Present Days</h4>
                  <h2 className="display-4 fw-bold mb-0">{attendanceStats.presentDays}</h2>
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card bg-danger text-white shadow">
                <div className="card-body text-center">
                  <i className="bi bi-x-circle" style={{ fontSize: '48px', opacity: 0.7 }}></i>
                  <h4 className="mt-3">Absent Days</h4>
                  <h2 className="display-4 fw-bold mb-0">{attendanceStats.absentDays}</h2>
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card bg-info text-white shadow">
                <div className="card-body text-center">
                  <i className="bi bi-percent" style={{ fontSize: '48px', opacity: 0.7 }}></i>
                  <h4 className="mt-3">Attendance %</h4>
                  <h2 className="display-4 fw-bold mb-0">{attendanceStats.attendancePercentage}%</h2>
                </div>
              </div>
            </div>
          </div>

          {/* Attendance Progress Bar */}
          <div className="card shadow mb-4">
            <div className="card-header bg-info text-white">
              <h5 className="mb-0">
                <i className="bi bi-graph-up me-2"></i>Attendance Overview
              </h5>
            </div>
            <div className="card-body">
              <div className="progress" style={{ height: '30px' }}>
                <div
                  className="progress-bar bg-success"
                  role="progressbar"
                  style={{ width: `${attendanceStats.attendancePercentage}%` }}
                >
                  <strong>{attendanceStats.attendancePercentage}% Present</strong>
                </div>
                <div
                  className="progress-bar bg-danger"
                  role="progressbar"
                  style={{ width: `${100 - attendanceStats.attendancePercentage}%` }}
                >
                  {attendanceStats.absentDays > 0 && (
                    <strong>{(100 - attendanceStats.attendancePercentage).toFixed(1)}% Absent</strong>
                  )}
                </div>
              </div>
              <div className="mt-3 text-center">
                {attendanceStats.attendancePercentage >= 75 ? (
                  <span className="badge bg-success fs-6">
                    <i className="bi bi-emoji-smile me-2"></i>Good Attendance! Keep it up!
                  </span>
                ) : (
                  <span className="badge bg-warning text-dark fs-6">
                    <i className="bi bi-exclamation-triangle me-2"></i>Attendance below 75%. Please improve!
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Attendance Table */}
          <div className="card shadow">
            <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
              <h5 className="mb-0">
                <i className="bi bi-table me-2"></i>Attendance History
              </h5>
              <span className="badge bg-light text-primary">{attendance.length} Records</span>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-striped table-hover mb-0">
                  <thead className="table-dark">
                    <tr>
                      <th className="text-center" style={{ width: '60px' }}>#</th>
                      <th>Date</th>
                      <th>Day</th>
                      <th className="text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.length > 0 ? (
                      attendance.map((record, index) => (
                        <tr key={record.attendanceId}>
                          <td className="text-center">{index + 1}</td>
                          <td>
                            <i className="bi bi-calendar3 me-2 text-muted"></i>
                            {record.date}
                          </td>
                          <td>
                            <i className="bi bi-calendar-day me-2 text-muted"></i>
                            {new Date(record.date).toLocaleDateString('en-US', { weekday: 'long' })}
                          </td>
                          <td className="text-center">
                            <span className={`badge ${record.status === 'Present' ? 'bg-success' : 'bg-danger'} px-3 py-2`}>
                              <i className={`bi ${record.status === 'Present' ? 'bi-check-circle-fill' : 'bi-x-circle-fill'} me-1`}></i>
                              {record.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="text-center py-5">
                          <i className="bi bi-inbox text-muted" style={{ fontSize: '64px' }}></i>
                          <p className="text-muted mt-3 mb-0">No attendance records found</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}

      {activeTab === 'results' && (
        <>
          {/* Statistics Cards */}
          <div className="row g-4 mb-5">
            <div className="col-6 col-lg-3">
              <div className="card bg-primary text-white shadow">
                <div className="card-body text-center">
                  <i className="bi bi-book" style={{ fontSize: '48px', opacity: 0.7 }}></i>
                  <h4 className="mt-3">Total Subjects</h4>
                  <h2 className="display-4 fw-bold mb-0">{resultStats.totalSubjects}</h2>
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card bg-success text-white shadow">
                <div className="card-body text-center">
                  <i className="bi bi-bar-chart" style={{ fontSize: '48px', opacity: 0.7 }}></i>
                  <h4 className="mt-3">Overall %</h4>
                  <h2 className="display-4 fw-bold mb-0">{resultStats.overallPercentage}%</h2>
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card bg-info text-white shadow">
                <div className="card-body text-center">
                  <i className="bi bi-arrow-up-circle" style={{ fontSize: '48px', opacity: 0.7 }}></i>
                  <h4 className="mt-3">Best Subject</h4>
                  <h5 className="fw-bold mb-0">{resultStats.bestSubject?.subject || '—'}</h5>
                  <small>{resultStats.bestSubject ? `${resultStats.bestSubject.percentage}%` : ''}</small>
                </div>
              </div>
            </div>
            <div className="col-6 col-lg-3">
              <div className="card bg-warning text-white shadow">
                <div className="card-body text-center">
                  <i className="bi bi-arrow-down-circle" style={{ fontSize: '48px', opacity: 0.7 }}></i>
                  <h4 className="mt-3">Needs Focus</h4>
                  <h5 className="fw-bold mb-0">{resultStats.weakestSubject?.subject || '—'}</h5>
                  <small>{resultStats.weakestSubject ? `${resultStats.weakestSubject.percentage}%` : ''}</small>
                </div>
              </div>
            </div>
          </div>

          {/* Semester-wise Results */}
          {sortedYears.length > 0 ? (
            sortedYears.map(year => (
              <div className="card shadow mb-4" key={year}>
                <div className="card-header bg-primary text-white d-flex justify-content-between align-items-center">
                  <h5 className="mb-0">
                    <i className="bi bi-calendar-range me-2"></i>{year}
                  </h5>
                  <span className="badge bg-light text-primary">
                    Avg: {yearAverage(resultsByYear[year])}%
                  </span>
                </div>
                <div className="card-body p-0">
                  <div className="table-responsive">
                    <table className="table table-striped table-hover mb-0">
                      <thead className="table-dark">
                        <tr>
                          <th className="text-center" style={{ width: '60px' }}>#</th>
                          <th>Subject</th>
                          <th className="text-center">Marks</th>
                          <th className="text-center">%</th>
                          <th className="text-center">Grade</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {resultsByYear[year].map((result, index) => (
                          <tr key={result.resultId}>
                            <td className="text-center">{index + 1}</td>
                            <td>
                              <i className="bi bi-journal-bookmark me-2 text-muted"></i>
                              <strong>{result.subject}</strong>
                            </td>
                            <td className="text-center">
                              <span className="badge bg-info px-3 py-2 fs-6">
                                {result.marks}/{result.maxMarks}
                              </span>
                            </td>
                            <td className="text-center">{result.percentage}%</td>
                            <td className="text-center">
                              <span className={`badge bg-${getGradeColor(result.grade)} px-3 py-2`}>
                                {result.grade}
                              </span>
                            </td>
                            <td>
                              <i className="bi bi-calendar3 me-2 text-muted"></i>
                              {result.date}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="card shadow">
              <div className="card-body text-center py-5">
                <i className="bi bi-inbox text-muted" style={{ fontSize: '64px' }}></i>
                <p className="text-muted mt-3 mb-0">No results available</p>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'analytics' && (
        <>
          {/* Overall Percentage */}
          <div className="card shadow mb-4">
            <div className="card-header bg-success text-white">
              <h5 className="mb-0">
                <i className="bi bi-trophy me-2"></i>Overall Percentage
              </h5>
            </div>
            <div className="card-body">
              {results.length > 0 ? (
                <div className="row align-items-center">
                  <div className="col-md-4 text-center">
                    <div
                      className={`rounded-circle d-inline-flex align-items-center justify-content-center ${overallBand.color}`}
                      style={{ width: '150px', height: '150px' }}
                    >
                      <div className="text-white">
                        <h1 className="display-4 fw-bold mb-0">{resultStats.overallPercentage}%</h1>
                        <small>Overall</small>
                      </div>
                    </div>
                  </div>
                  <div className="col-md-8">
                    <p className="text-muted mb-2">
                      Total marks obtained across all {resultStats.totalSubjects} recorded
                      subject{resultStats.totalSubjects === 1 ? '' : 's'}, out of total maximum
                      marks — weighted correctly even when subjects carry different maximums.
                    </p>
                    <div className="progress mb-2" style={{ height: '25px' }}>
                      <div
                        className={`progress-bar ${overallBand.color}`}
                        role="progressbar"
                        style={{ width: `${resultStats.overallPercentage}%` }}
                      >
                        {resultStats.overallPercentage}%
                      </div>
                    </div>
                    <p className="text-muted mb-0">{overallBand.remark}</p>
                  </div>
                </div>
              ) : (
                <p className="text-muted text-center py-4 mb-0">No results available yet.</p>
              )}
            </div>
          </div>

          {/* Subject-wise Marks Chart */}
          <div className="card shadow mb-4">
            <div className="card-header bg-primary text-white">
              <h5 className="mb-0">
                <i className="bi bi-bar-chart-line me-2"></i>Subject-wise Marks
              </h5>
            </div>
            <div className="card-body">
              {subjectChartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={subjectChartData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="subject" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="marks" fill="#0d6efd" name="Marks Obtained" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="maxMarks" fill="#ced4da" name="Maximum Marks" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-muted text-center py-4 mb-0">No result records yet.</p>
              )}
            </div>
          </div>

          {/* Attendance Trend Chart */}
          <div className="card shadow">
            <div className="card-header bg-info text-white">
              <h5 className="mb-0">
                <i className="bi bi-graph-up-arrow me-2"></i>
                Attendance Trend ({attendanceTrend.granularity === 'monthly' ? 'Monthly' : 'Weekly'})
              </h5>
            </div>
            <div className="card-body">
              {attendanceTrend.data.length > 0 ? (
                <ResponsiveContainer width="100%" height={320}>
                  <LineChart data={attendanceTrend.data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis domain={[0, 100]} unit="%" />
                    <Tooltip formatter={(value) => [`${value}%`, 'Attendance']} />
                    <Line type="monotone" dataKey="percentage" stroke="#0dcaf0" strokeWidth={2} dot={{ r: 4 }} name="Attendance %" />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-muted text-center py-4 mb-0">No attendance records yet.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default AcademicRecords
