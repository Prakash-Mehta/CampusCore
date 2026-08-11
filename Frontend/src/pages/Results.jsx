import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../services/api'
import RequiredLabel from '../components/RequiredLabel'
import { getGradeColor } from '../utils/badgeUtils'
import * as XLSX from 'xlsx'

// This module supports a single Final Exam workflow only. The project has
// been fully simplified away from multiple exam types - the examType column
// has been removed from the entity, DTOs, service layer, and API, and this
// module no longer reads, writes, or filters on it in any form.
const Results = () => {
  const navigate = useNavigate()

  const [students, setStudents] = useState([])
  const [availableClasses, setAvailableClasses] = useState([])
  const [allResults, setAllResults] = useState([])
  const [filteredResults, setFilteredResults] = useState([])

  const [initialLoading, setInitialLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })
  const [activeTab, setActiveTab] = useState('enter')

  const [filters, setFilters] = useState({
    className: '',
    academicYear: '2025-26',
    subject: '',
    dateFrom: '',
    dateTo: '',
    search: ''
  })

  const [manualResults, setManualResults] = useState([])
  const [selectedClass, setSelectedClass] = useState('')

  const [bulkPreview, setBulkPreview] = useState([])

  const [showEditModal, setShowEditModal] = useState(false)
  const [editingResult, setEditingResult] = useState(null)
  const [editFormData, setEditFormData] = useState({
    studentId: '',
    subject: '',
    marks: '',
    maxMarks: 100,
    academicYear: '2025-26'
  })

  const subjects = ['Mathematics', 'Science', 'English', 'Hindi', 'Social Studies', 'Geography']
  const academicYears = ['2024-25', '2025-26', '2026-27']

  const loadInitialData = async () => {
    setInitialLoading(true)
    setLoadError('')
    try {
      const [classesRes, studentsRes, resultsRes] = await Promise.all([
        api.get('/user/classes'),
        api.get('/user/students'),
        api.get('/result/all')
      ])
      setAvailableClasses(classesRes.data.data)
      setStudents(studentsRes.data.data)
      setAllResults(resultsRes.data.data)
    } catch (error) {
      setLoadError('Failed to load result data. Please try again.')
    } finally {
      setInitialLoading(false)
    }
  }

  useEffect(() => {
    loadInitialData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    applyFilters()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allResults, filters])

  // Keep the manual-entry grid's defaults in sync if the teacher changes the
  // Academic Year selector after already picking a class - otherwise cells
  // would silently keep matching against the old year.
  useEffect(() => {
    if (selectedClass) {
      handleClassSelect(selectedClass)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.academicYear])

  // Silent background refresh used after a save/update/delete - the action
  // itself already reports success or failure, so a failed refresh here just
  // means the list stays stale until the next successful fetch.
  const fetchResults = async () => {
    try {
      const response = await api.get('/result/all')
      setAllResults(response.data.data)
    } catch (error) {
      console.error('Error fetching results:', error)
    }
  }

  // A result is a "duplicate" to the backend when student, subject and
  // academic year all match an existing record (see
  // existsByStudentAndSubjectAndAcademicYear). With examType removed, this
  // is a straightforward match on those three fields.
  const findExistingResult = (studentId, subject, academicYear) => {
    return allResults.find(
      (r) =>
        r.studentId === studentId &&
        r.subject === subject &&
        r.academicYear === academicYear
    )
  }

  const applyFilters = () => {
    let filtered = [...allResults]

    if (filters.className) {
      filtered = filtered.filter(r => r.className === filters.className)
    }
    if (filters.academicYear) {
      filtered = filtered.filter(r => r.academicYear === filters.academicYear)
    }
    if (filters.subject) {
      filtered = filtered.filter(r => r.subject === filters.subject)
    }
    if (filters.dateFrom) {
      filtered = filtered.filter(r => new Date(r.date) >= new Date(filters.dateFrom))
    }
    if (filters.dateTo) {
      filtered = filtered.filter(r => new Date(r.date) <= new Date(filters.dateTo))
    }
    if (filters.search.trim()) {
      const q = filters.search.trim().toLowerCase()
      filtered = filtered.filter(r =>
        (r.studentName || '').toLowerCase().includes(q) ||
        String(r.rollNo ?? '').toLowerCase().includes(q) ||
        (r.subject || '').toLowerCase().includes(q)
      )
    }

    setFilteredResults(filtered)
  }

  const clearFilters = () => {
    setFilters({ className: '', academicYear: '2025-26', subject: '', dateFrom: '', dateTo: '', search: '' })
  }

  const calculateGrade = (marks, maxMarks = 100) => {
    const percentage = (marks / maxMarks) * 100
    if (percentage >= 90) return 'A+'
    if (percentage >= 80) return 'A'
    if (percentage >= 70) return 'B+'
    if (percentage >= 60) return 'B'
    if (percentage >= 50) return 'C+'
    if (percentage >= 40) return 'C'
    if (percentage >= 33) return 'D'
    return 'F'
  }

  const handleClassSelect = (className) => {
    setSelectedClass(className)
    const classStudents = students.filter(s => s.className === className)
    const academicYear = filters.academicYear || '2025-26'

    const initialResults = classStudents.map(student => ({
      studentId: student.studentId,
      studentName: student.username,
      rollNo: student.rollNo,
      results: subjects.map(subject => {
        const existing = findExistingResult(student.studentId, subject, academicYear)
        return {
          subject,
          marks: existing ? String(existing.marks) : '',
          maxMarks: existing ? existing.maxMarks : 100,
          academicYear,
          existingResultId: existing ? existing.resultId : null
        }
      })
    }))

    setManualResults(initialResults)
  }

  const handleManualFieldChange = (studentIndex, subjectIndex, field, value) => {
    const updated = [...manualResults]
    updated[studentIndex].results[subjectIndex][field] = value
    setManualResults(updated)
  }

  // Shared by both the manual grid and bulk upload flows below: creates
  // genuinely new records via /result/upload-bulk and routes corrections to
  // PUT /result/{id} one at a time, since the backend rejects duplicate
  // create attempts (see findExistingResult above). Each caller keeps its
  // own message wording and post-submit state reset.
  const submitResults = async (toCreate, toUpdate) => {
    let createdCount = 0
    let createErrors = []
    if (toCreate.length > 0) {
      const response = await api.post('/result/upload-bulk', toCreate)
      createdCount = response.data.data.successCount ?? toCreate.length
      if (response.data.data.errors) createErrors = response.data.data.errors
    }

    let updatedCount = 0
    const updateFailures = []
    if (toUpdate.length > 0) {
      const settled = await Promise.allSettled(
        toUpdate.map(({ id, payload }) => api.put(`/result/${id}`, payload))
      )
      settled.forEach((outcome, index) => {
        if (outcome.status === 'fulfilled') {
          updatedCount++
        } else {
          updateFailures.push(toUpdate[index].label)
        }
      })
    }

    await fetchResults()

    return { createdCount, updatedCount, failures: [...createErrors, ...updateFailures] }
  }

  const handleManualSubmit = async () => {
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const toCreate = []
      const toUpdate = []
      const invalidMarks = []

      manualResults.forEach((student) => {
        student.results.forEach((result) => {
          if (result.marks && result.marks !== '') {
            const marks = parseFloat(result.marks)
            const maxMarks = parseFloat(result.maxMarks) || 100

            if (marks < 0 || marks > maxMarks) {
              invalidMarks.push(`${student.studentName} - ${result.subject}`)
              return
            }

            const payload = {
              studentId: student.studentId,
              subject: result.subject,
              marks: marks,
              maxMarks: maxMarks,
              academicYear: result.academicYear
            }

            // A cell that was pre-filled from an existing record is a
            // correction, not a new entry - route it to PUT so it actually
            // saves instead of being silently rejected as a duplicate by
            // the bulk-create endpoint.
            if (result.existingResultId) {
              toUpdate.push({
                id: result.existingResultId,
                payload,
                label: `${student.studentName} - ${result.subject}`
              })
            } else {
              toCreate.push(payload)
            }
          }
        })
      })

      if (invalidMarks.length > 0) {
        setMessage({
          type: 'warning',
          text: `Invalid marks found (must be between 0 and max marks): ${invalidMarks.slice(0, 3).join(', ')}${invalidMarks.length > 3 ? '...' : ''}`
        })
        setLoading(false)
        return
      }

      if (toCreate.length === 0 && toUpdate.length === 0) {
        setMessage({ type: 'warning', text: 'Please enter at least one mark' })
        setLoading(false)
        return
      }

      const { createdCount, updatedCount, failures } = await submitResults(toCreate, toUpdate)

      if (failures.length === 0) {
        setMessage({
          type: 'success',
          text: `Saved successfully: ${createdCount} new, ${updatedCount} updated.`
        })
      } else {
        setMessage({
          type: 'warning',
          text: `Saved ${createdCount} new and ${updatedCount} updated. ${failures.length} failed: ${failures.slice(0, 3).join('; ')}${failures.length > 3 ? '...' : ''}`
        })
      }

      setManualResults([])
      setSelectedClass('')

      setTimeout(() => setMessage({ type: '', text: '' }), 6000)
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.response?.data?.message || 'Failed to upload results'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = (e) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()

    reader.onload = (event) => {
      try {
        const workbook = XLSX.read(event.target.result, { type: 'binary' })
        const sheetName = workbook.SheetNames[0]
        const sheet = workbook.Sheets[sheetName]
        const data = XLSX.utils.sheet_to_json(sheet)

        const formattedData = data.map((row, index) => {
          const studentId = parseInt(row['Student ID'] || row['studentId'])
          const subject = row['Subject'] || row['subject']
          const academicYear = row['Academic Year'] || row['academicYear'] || filters.academicYear || '2025-26'
          const existing = findExistingResult(studentId, subject, academicYear)

          return {
            row: index + 2,
            studentId,
            rollNo: row['Roll No'] || row['rollNo'],
            studentName: row['Student Name'] || row['studentName'],
            className: row['Class'] || row['className'],
            subject,
            marks: parseFloat(row['Marks'] || row['marks']),
            maxMarks: parseFloat(row['Max Marks'] || row['maxMarks']) || 100,
            academicYear,
            grade: '',
            existingResultId: existing ? existing.resultId : null
          }
        })

        formattedData.forEach(item => {
          item.grade = calculateGrade(item.marks, item.maxMarks)
        })

        setBulkPreview(formattedData)
      } catch (error) {
        setMessage({ type: 'danger', text: 'Error reading file. Please check format.' })
      }
    }

    reader.readAsBinaryString(file)
  }

  const handleBulkSubmit = async () => {
    setLoading(true)
    setMessage({ type: '', text: '' })

    try {
      const invalidRows = bulkPreview.filter(row => {
        const marks = parseFloat(row.marks)
        const maxMarks = row.maxMarks || 100
        return !row.studentId || !row.subject || isNaN(marks) || marks < 0 || marks > maxMarks
      })

      if (invalidRows.length > 0) {
        setMessage({
          type: 'warning',
          text: `Please fix invalid rows: ${invalidRows.map(r => r.row).join(', ')} (marks must be between 0 and max marks)`
        })
        setLoading(false)
        return
      }

      // Rows that matched an existing record are corrections and must go
      // through PUT - sending them to upload-bulk again would just get
      // rejected as duplicates, same class of bug as the old attendance grid.
      const toCreate = bulkPreview
        .filter(row => !row.existingResultId)
        .map(row => ({
          studentId: row.studentId,
          subject: row.subject,
          marks: row.marks,
          maxMarks: row.maxMarks,
          academicYear: row.academicYear
        }))

      const toUpdate = bulkPreview
        .filter(row => row.existingResultId)
        .map(row => ({
          id: row.existingResultId,
          payload: {
            studentId: row.studentId,
            subject: row.subject,
            marks: row.marks,
            maxMarks: row.maxMarks,
            academicYear: row.academicYear
          },
          label: `Row ${row.row} (${row.studentName || row.studentId})`
        }))

      const { createdCount, updatedCount, failures } = await submitResults(toCreate, toUpdate)

      if (failures.length === 0) {
        setMessage({
          type: 'success',
          text: `Saved successfully: ${createdCount} new, ${updatedCount} updated.`
        })
      } else {
        setMessage({
          type: 'warning',
          text: `Saved ${createdCount} new and ${updatedCount} updated. ${failures.length} failed: ${failures.slice(0, 3).join('; ')}${failures.length > 3 ? '...' : ''}`
        })
      }

      setBulkPreview([])

      setTimeout(() => setMessage({ type: '', text: '' }), 6000)
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.response?.data?.message || 'Failed to upload results'
      })
    } finally {
      setLoading(false)
    }
  }

  const downloadTemplate = () => {
    const template = [
      {
        'Student ID': '1',
        'Roll No': '34',
        'Student Name': 'Sample Student',
        'Class': '10',
        'Subject': 'Mathematics',
        'Marks': '85',
        'Max Marks': '100',
        'Academic Year': '2025-26'
      }
    ]

    const ws = XLSX.utils.json_to_sheet(template)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Results Template')
    XLSX.writeFile(wb, 'results_template.xlsx')
  }

  const handleEdit = (result) => {
    setEditFormData({
      studentId: result.studentId,
      subject: result.subject,
      marks: result.marks,
      maxMarks: result.maxMarks || 100,
      academicYear: result.academicYear
    })
    setEditingResult(result)
    setShowEditModal(true)
  }

  const handleUpdate = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      const marks = parseFloat(editFormData.marks)
      const maxMarks = parseFloat(editFormData.maxMarks) || 100

      if (marks < 0 || marks > maxMarks) {
        setMessage({
          type: 'warning',
          text: `Marks must be between 0 and ${maxMarks}`
        })
        setLoading(false)
        return
      }

      await api.put(`/result/${editingResult.resultId}`, editFormData)
      setMessage({ type: 'success', text: 'Result updated successfully!' })
      setShowEditModal(false)
      setEditingResult(null)
      fetchResults()
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.response?.data?.message || 'Failed to update result'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (resultId) => {
    if (!window.confirm('Are you sure you want to delete this result?')) return

    try {
      await api.delete(`/result/${resultId}`)
      setMessage({ type: 'success', text: 'Result deleted successfully!' })
      fetchResults()
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.response?.data?.message || 'Failed to delete result'
      })
    }
  }

  const exportResults = () => {
    const exportData = filteredResults.map(r => ({
      'Student Name': r.studentName,
      'Roll No': r.rollNo,
      'Class': r.className,
      'Subject': r.subject,
      'Marks': r.marks,
      'Max Marks': r.maxMarks,
      'Percentage': ((r.marks / r.maxMarks) * 100).toFixed(2),
      'Grade': r.grade,
      'Academic Year': r.academicYear,
      'Date': r.date,
      'Remarks': r.remarks || ''
    }))

    const ws = XLSX.utils.json_to_sheet(exportData)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Results')
    XLSX.writeFile(wb, `results_${new Date().toISOString().split('T')[0]}.xlsx`)
  }

  if (initialLoading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border" role="status"></div>
      </div>
    )
  }

  return (
    <div className="container-fluid py-4 results-page">
      <button className="btn btn-outline-secondary mb-3" onClick={() => navigate(-1)}>
        <i className="bi bi-arrow-left"></i> Back
      </button>

      <h1 className="mb-4">
        <i className="bi bi-graph-up text-success me-2"></i>
        Result Management
      </h1>

      {loadError && (
        <div className="alert alert-warning alert-dismissible fade show" role="alert">
          <i className="bi bi-exclamation-triangle-fill me-2"></i>
          {loadError}
          <button type="button" className="btn btn-sm btn-outline-secondary ms-3" onClick={loadInitialData}>
            Retry
          </button>
          <button type="button" className="btn-close" onClick={() => setLoadError('')}></button>
        </div>
      )}

      {message.text && (
        <div className={`alert alert-${message.type} alert-dismissible fade show`} role="alert">
          <i className={`bi ${message.type === 'success' ? 'bi-check-circle-fill' : 'bi-exclamation-triangle-fill'} me-2`}></i>
          {message.text}
          <button type="button" className="btn-close" onClick={() => setMessage({ type: '', text: '' })}></button>
        </div>
      )}

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button type="button" className={`nav-link ${activeTab === 'enter' ? 'active' : ''}`} onClick={() => setActiveTab('enter')}>
            <i className="bi bi-table me-2"></i>Enter Results
          </button>
        </li>
        <li className="nav-item">
          <button type="button" className={`nav-link ${activeTab === 'bulk' ? 'active' : ''}`} onClick={() => setActiveTab('bulk')}>
            <i className="bi bi-file-earmark-spreadsheet me-2"></i>Bulk Upload
          </button>
        </li>
        <li className="nav-item">
          <button type="button" className={`nav-link ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>
            <i className="bi bi-list-ul me-2"></i>All Results
          </button>
        </li>
      </ul>

      {activeTab === 'enter' && (
        <div className="card shadow-sm mb-4">
          <div className="card-header bg-success text-white">
            <h5 className="mb-0">
              <i className="bi bi-table me-2"></i>Final Exam Result Entry
            </h5>
          </div>
          <div className="card-body">
            <div className="row mb-4">
              <div className="col-md-3">
                <RequiredLabel htmlFor="results-class" required>Select Class</RequiredLabel>
                <select id="results-class" className="form-select" value={selectedClass} onChange={(e) => handleClassSelect(e.target.value)}>
                  <option value="">Choose Class</option>
                  {availableClasses.map(cls => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </select>
              </div>
              <div className="col-md-3">
                <RequiredLabel htmlFor="results-academic-year">Academic Year</RequiredLabel>
                <select id="results-academic-year" className="form-select" value={filters.academicYear} onChange={(e) => setFilters({ ...filters, academicYear: e.target.value })}>
                  {academicYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              <div className="col-md-6 d-flex align-items-end">
                {selectedClass && (
                  <button className="btn btn-success w-100" onClick={handleManualSubmit} disabled={loading || manualResults.length === 0}>
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Saving...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-upload me-2"></i>Save All Results
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {manualResults.length > 0 && (
              <div className="table-responsive">
                <table className="table table-bordered table-hover manual-grid">
                  <thead className="table-success">
                    <tr>
                      <th rowSpan="2">Roll No</th>
                      <th rowSpan="2">Student Name</th>
                      {subjects.map(subject => (
                        <th key={subject} colSpan="3" className="text-center">{subject}</th>
                      ))}
                    </tr>
                    <tr>
                      {subjects.map(subject => (
                        <React.Fragment key={subject}>
                          <th className="text-center subject-divider" style={{ minWidth: '80px' }}>Marks</th>
                          <th className="text-center" style={{ minWidth: '80px' }}>Max</th>
                          <th className="text-center" style={{ minWidth: '60px' }}>Grade</th>
                        </React.Fragment>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {manualResults.map((student, studentIndex) => (
                      <tr key={student.studentId}>
                        <td>{student.rollNo}</td>
                        <td>{student.studentName}</td>
                        {student.results.map((result, subjectIndex) => {
                          const grade = result.marks ? calculateGrade(parseFloat(result.marks), parseFloat(result.maxMarks) || 100) : '-'
                          return (
                            <React.Fragment key={subjectIndex}>
                              <td className="subject-divider">
                                <input
                                  type="number"
                                  className="form-control form-control-sm"
                                  min="0"
                                  max={result.maxMarks}
                                  step="0.01"
                                  value={result.marks}
                                  onChange={(e) => handleManualFieldChange(studentIndex, subjectIndex, 'marks', e.target.value)}
                                  placeholder="0"
                                />
                              </td>
                              <td>
                                <input
                                  type="number"
                                  className="form-control form-control-sm"
                                  min="1"
                                  value={result.maxMarks}
                                  onChange={(e) => handleManualFieldChange(studentIndex, subjectIndex, 'maxMarks', e.target.value)}
                                />
                              </td>
                              <td className="text-center">
                                <span className={`badge bg-${getGradeColor(grade)}`}>{grade}</span>
                              </td>
                            </React.Fragment>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {selectedClass && manualResults.length === 0 && (
              <div className="alert alert-info">
                <i className="bi bi-info-circle me-2"></i>
                No students found in Class {selectedClass}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'bulk' && (
        <div className="card shadow-sm mb-4">
          <div className="card-header bg-primary text-white">
            <h5 className="mb-0">
              <i className="bi bi-file-earmark-spreadsheet me-2"></i>Bulk Final Result Upload
            </h5>
          </div>
          <div className="card-body">
            <div className="row mb-3">
              <div className="col-md-6">
                <RequiredLabel htmlFor="bulk-upload-file">Upload Excel/CSV File</RequiredLabel>
                <input id="bulk-upload-file" type="file" className="form-control" accept=".xlsx, .xls, .csv" onChange={handleFileUpload} />
                <small className="text-muted">Supported formats: .xlsx, .xls, .csv</small>
              </div>
              <div className="col-md-6 d-flex align-items-end">
                <button className="btn btn-outline-secondary w-100" onClick={downloadTemplate}>
                  <i className="bi bi-download me-2"></i>Download Template
                </button>
              </div>
            </div>

            {bulkPreview.length > 0 && (
              <>
                <div className="alert alert-info d-flex justify-content-between align-items-center">
                  <span>
                    <i className="bi bi-info-circle me-2"></i>
                    Preview: {bulkPreview.length} records found. Review and upload.
                  </span>
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => setBulkPreview([])}>
                    Clear
                  </button>
                </div>

                <div className="table-responsive mb-3" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  <table className="table table-sm table-bordered table-hover">
                    <thead className="table-primary sticky-top">
                      <tr>
                        <th>Row</th>
                        <th>Student ID</th>
                        <th>Roll No</th>
                        <th>Name</th>
                        <th>Class</th>
                        <th>Subject</th>
                        <th>Marks</th>
                        <th>Max</th>
                        <th>Grade</th>
                        <th>Academic Year</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bulkPreview.map((row, index) => (
                        <tr key={index} className={!row.studentId || !row.subject || isNaN(row.marks) ? 'table-danger' : ''}>
                          <td>{row.row}</td>
                          <td>{row.studentId}</td>
                          <td>{row.rollNo}</td>
                          <td>{row.studentName}</td>
                          <td>{row.className}</td>
                          <td>{row.subject}</td>
                          <td>{row.marks}</td>
                          <td>{row.maxMarks}</td>
                          <td>
                            <span className={`badge bg-${getGradeColor(row.grade)}`}>{row.grade}</span>
                          </td>
                          <td>{row.academicYear}</td>
                          <td>
                            {row.existingResultId ? (
                              <span className="badge bg-warning text-dark">Update</span>
                            ) : (
                              <span className="badge bg-success">New</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button className="btn btn-primary w-100" onClick={handleBulkSubmit} disabled={loading}>
                  {loading ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2"></span>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-cloud-upload me-2"></i>
                      Upload {bulkPreview.length} Results
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {activeTab === 'all' && (
        <div className="card shadow-sm">
          <div className="card-header bg-info text-white d-flex justify-content-between align-items-center">
            <h5 className="mb-0">
              <i className="bi bi-list-ul me-2"></i>All Results
            </h5>
            <button className="btn btn-light btn-sm" onClick={exportResults}>
              <i className="bi bi-download me-2"></i>Export
            </button>
          </div>

          <div className="card-body">
            <div className="row mb-3">
              <div className="col-md-8">
                <label className="form-label small text-muted mb-1" htmlFor="result-search">
                  Find a result
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-white">
                    <i className="bi bi-search"></i>
                  </span>
                  <input
                    id="result-search"
                    type="text"
                    className="form-control"
                    placeholder="Search by student name, roll number or subject"
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    aria-label="Search results by student name, roll number or subject"
                  />
                  {filters.search && (
                    <button className="btn btn-outline-secondary" type="button" onClick={() => setFilters({ ...filters, search: '' })} title="Clear search">
                      <i className="bi bi-x-lg"></i>
                    </button>
                  )}
                </div>
                {filters.search && (
                  <div className="form-text">
                    Showing {filteredResults.length} of {allResults.length} results
                  </div>
                )}
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-md-2">
                <select className="form-select form-select-sm" value={filters.className} onChange={(e) => setFilters({ ...filters, className: e.target.value })}>
                  <option value="">All Classes</option>
                  {availableClasses.map(cls => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <select className="form-select form-select-sm" value={filters.academicYear} onChange={(e) => setFilters({ ...filters, academicYear: e.target.value })}>
                  <option value="">All Years</option>
                  {academicYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <select className="form-select form-select-sm" value={filters.subject} onChange={(e) => setFilters({ ...filters, subject: e.target.value })}>
                  <option value="">All Subjects</option>
                  {subjects.map(sub => (
                    <option key={sub} value={sub}>{sub}</option>
                  ))}
                </select>
              </div>
              <div className="col-md-2">
                <input type="date" className="form-control form-control-sm" value={filters.dateFrom} onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })} placeholder="From Date" />
              </div>
              <div className="col-md-2">
                <input type="date" className="form-control form-control-sm" value={filters.dateTo} onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })} placeholder="To Date" />
              </div>
              <div className="col-md-2">
                <button className="btn btn-outline-secondary btn-sm w-100" onClick={clearFilters}>
                  Clear Filters
                </button>
              </div>
            </div>

            <div className="table-responsive" style={{ maxHeight: '600px', overflowY: 'auto' }}>
              <table className="table table-hover table-sm">
                <thead className="sticky-top bg-light">
                  <tr>
                    <th>Student</th>
                    <th>Roll No</th>
                    <th>Class</th>
                    <th>Subject</th>
                    <th>Marks</th>
                    <th>Grade</th>
                    <th>Academic Year</th>
                    <th>Date</th>
                    <th>Remarks</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredResults.length > 0 ? (
                    filteredResults.map((result) => (
                      <tr key={result.resultId}>
                        <td>{result.studentName}</td>
                        <td>{result.rollNo}</td>
                        <td>{result.className}</td>
                        <td>{result.subject}</td>
                        <td>
                          <span className="badge bg-light text-dark">
                            {result.marks}/{result.maxMarks}
                          </span>
                          <small className="text-muted ms-1">
                            ({((result.marks / result.maxMarks) * 100).toFixed(1)}%)
                          </small>
                        </td>
                        <td>
                          <span className={`badge bg-${getGradeColor(result.grade)}`}>{result.grade}</span>
                        </td>
                        <td>{result.academicYear}</td>
                        <td>{result.date}</td>
                        <td>
                          <small className="text-muted">{result.remarks || '-'}</small>
                        </td>
                        <td>
                          <button className="btn btn-sm btn-warning me-1" onClick={() => handleEdit(result)} title="Edit">
                            <i className="bi bi-pencil-fill"></i>
                          </button>
                          <button className="btn btn-sm btn-danger" onClick={() => handleDelete(result.resultId)} title="Delete">
                            <i className="bi bi-trash-fill"></i>
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={10} className="text-center text-muted">
                        No results found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {showEditModal && editingResult && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content">
              <div className="modal-header bg-warning text-white">
                <h5 className="modal-title">
                  <i className="bi bi-pencil-fill me-2"></i>Edit Result
                </h5>
                <button type="button" className="btn-close btn-close-white" onClick={() => { setShowEditModal(false); setEditingResult(null) }}></button>
              </div>
              <form onSubmit={handleUpdate}>
                <div className="modal-body">
                  <div className="mb-3">
                    <RequiredLabel htmlFor="edit-result-student" required>Student</RequiredLabel>
                    <select id="edit-result-student" className="form-select" value={editFormData.studentId} onChange={(e) => setEditFormData({ ...editFormData, studentId: e.target.value })} required>
                      <option value="">Select Student</option>
                      {students.map((student) => (
                        <option key={student.studentId} value={student.studentId}>
                          {student.username} - {student.rollNo} ({student.className})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="mb-3">
                    <RequiredLabel htmlFor="edit-result-subject">Subject</RequiredLabel>
                    <select id="edit-result-subject" className="form-select" value={editFormData.subject} onChange={(e) => setEditFormData({ ...editFormData, subject: e.target.value })} required>
                      {subjects.map(sub => (
                        <option key={sub} value={sub}>{sub}</option>
                      ))}
                    </select>
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <RequiredLabel htmlFor="edit-result-marks" required>Marks</RequiredLabel>
                      <input
                        id="edit-result-marks"
                        type="number"
                        className="form-control"
                        value={editFormData.marks}
                        onChange={(e) => setEditFormData({ ...editFormData, marks: e.target.value })}
                        min="0"
                        max={editFormData.maxMarks}
                        step="0.01"
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <RequiredLabel htmlFor="edit-result-maxmarks" required>Max Marks</RequiredLabel>
                      <input
                        id="edit-result-maxmarks"
                        type="number"
                        className="form-control"
                        value={editFormData.maxMarks}
                        onChange={(e) => setEditFormData({ ...editFormData, maxMarks: e.target.value })}
                        min="1"
                        required
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Grade (Auto-calculated)</label>
                    <div>
                      <span className={`badge bg-${getGradeColor(calculateGrade(editFormData.marks, editFormData.maxMarks))} fs-5`}>
                        {calculateGrade(editFormData.marks, editFormData.maxMarks)}
                      </span>
                    </div>
                  </div>
                  <div className="mb-3">
                    <RequiredLabel htmlFor="edit-result-academic-year">Academic Year</RequiredLabel>
                    <select id="edit-result-academic-year" className="form-select" value={editFormData.academicYear} onChange={(e) => setEditFormData({ ...editFormData, academicYear: e.target.value })} required>
                      {academicYears.map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => { setShowEditModal(false); setEditingResult(null) }}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-warning" disabled={loading}>
                    {loading ? 'Updating...' : 'Update Result'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Results
