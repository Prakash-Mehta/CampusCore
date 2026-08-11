import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import AlertMessage from '../components/AlertMessage'
import BackToDashboardButton from '../components/BackToDashboardButton'
import RequiredLabel from '../components/RequiredLabel'

const FeeManagement = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [fees, setFees] = useState([])
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingFee, setEditingFee] = useState(null)
  const [saving, setSaving] = useState(false)
  const [formData, setFormData] = useState({
    studentId: '',
    feeType: 'Tuition',
    amount: '',
    dueDate: new Date().toISOString().split('T')[0],
    paidDate: '',
    status: 'Unpaid',
    remarks: ''
  })
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [feeToDelete, setFeeToDelete] = useState(null)
  const [message, setMessage] = useState({ type: '', text: '' })

  // --- Assign Fee by Class (new, additive workflow) ---
  const [classes, setClasses] = useState([])
  const [showAssignModal, setShowAssignModal] = useState(false)
  const [assigning, setAssigning] = useState(false)
  const [assignFormData, setAssignFormData] = useState({
    className: '',
    feeType: 'Tuition',
    amount: '',
    dueDate: new Date().toISOString().split('T')[0],
    paidDate: '',
    status: 'Unpaid',
    remarks: ''
  })
  const [assignResult, setAssignResult] = useState(null)
  const [showAssignResultModal, setShowAssignResultModal] = useState(false)

  useEffect(() => {
    fetchData()
  }, [])

  const handleBack = () => {
    navigate(-1)
  }

  const fetchData = async () => {
    try {
      const endpoint = user?.role === 'Admin' ? '/studentmanagement/fee/all' : `/studentmanagement/fee/student/${user?.studentId}`
      const [feesRes, studentsRes, classesRes] = await Promise.all([
        api.get(endpoint),
        user?.role === 'Admin' ? api.get('/user/students') : Promise.resolve({ data: { data: [] } }),
        user?.role === 'Admin' ? api.get('/user/classes') : Promise.resolve({ data: { data: [] } })
      ])
      setFees(feesRes.data.data)
      setStudents(studentsRes.data.data)
      setClasses(classesRes.data.data)
    } catch (error) {
      console.error('Error fetching data:', error)
      setMessage({ type: 'danger', text: 'Failed to load data' })
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving) return
    if (Number(formData.amount) <= 0) {
      setMessage({ type: 'danger', text: 'Amount must be greater than zero' })
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
      return
    }
    // Mirrors FeeServiceImpl.validateStatusPaidDateConsistency: a Paid fee
    // must carry a paid date. Checked client-side so the user sees this
    // before a network round-trip; the backend still enforces it too.
    if (formData.status === 'Paid' && !formData.paidDate) {
      setMessage({ type: 'danger', text: 'Paid date is required when status is Paid.' })
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
      return
    }
    setSaving(true)
    try {
      if (editingFee) {
        await api.put(`/studentmanagement/fee/${editingFee.feeId}`, formData)
        setMessage({ type: 'success', text: 'Fee updated successfully!' })
      } else {
        await api.post('/studentmanagement/fee', formData)
        setMessage({ type: 'success', text: 'Fee created successfully!' })
      }
      setShowModal(false)
      resetForm()
      fetchData()
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.response?.data?.message || 'Operation failed'
      })
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (fee) => {
    setFormData({
      studentId: fee.studentId || '',
      feeType: fee.feeType,
      amount: fee.amount,
      dueDate: fee.dueDate,
      paidDate: fee.paidDate || '',
      status: fee.status,
      remarks: fee.remarks || ''
    })
    setEditingFee(fee)
    setShowModal(true)
  }

  const handleDeleteClick = (fee) => {
    setFeeToDelete(fee)
    setShowDeleteModal(true)
  }

  const confirmDelete = async () => {
    if (!feeToDelete) return

    try {
      await api.delete(`/studentmanagement/fee/${feeToDelete.feeId}`)
      setMessage({ type: 'success', text: 'Fee deleted successfully!' })
      setShowDeleteModal(false)
      setFeeToDelete(null)
      fetchData()
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.response?.data?.message || 'Failed to delete fee'
      })
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    }
  }

  const resetForm = () => {
    setFormData({
      studentId: '',
      feeType: 'Tuition',
      amount: '',
      dueDate: new Date().toISOString().split('T')[0],
      paidDate: '',
      status: 'Unpaid',
      remarks: ''
    })
    setEditingFee(null)
  }

  const openModal = () => {
    resetForm()
    setShowModal(true)
  }

  const closeModal = () => {
    setShowModal(false)
    resetForm()
  }

  // --- Assign Fee by Class handlers (new, additive workflow) ---
  const resetAssignForm = () => {
    setAssignFormData({
      className: '',
      feeType: 'Tuition',
      amount: '',
      dueDate: new Date().toISOString().split('T')[0],
      paidDate: '',
      status: 'Unpaid',
      remarks: ''
    })
  }

  const openAssignModal = () => {
    resetAssignForm()
    setShowAssignModal(true)
  }

  const closeAssignModal = () => {
    setShowAssignModal(false)
    resetAssignForm()
  }

  const closeAssignResultModal = () => {
    setShowAssignResultModal(false)
    setAssignResult(null)
  }

  const handleAssignSubmit = async (e) => {
    e.preventDefault()
    if (assigning) return
    if (!assignFormData.className) {
      setMessage({ type: 'danger', text: 'Please select a class' })
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
      return
    }
    if (Number(assignFormData.amount) <= 0) {
      setMessage({ type: 'danger', text: 'Amount must be greater than zero' })
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
      return
    }
    // Same Paid/paidDate consistency rule as the single-fee form; the
    // batch endpoint calls the identical backend check for this request.
    if (assignFormData.status === 'Paid' && !assignFormData.paidDate) {
      setMessage({ type: 'danger', text: 'Paid date is required when status is Paid.' })
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
      return
    }
    setAssigning(true)
    try {
      const res = await api.post('/studentmanagement/fee/assign-by-class', assignFormData)
      setAssignResult(res.data.data)
      setShowAssignModal(false)
      resetAssignForm()
      setShowAssignResultModal(true)
      fetchData()
    } catch (error) {
      setMessage({
        type: 'danger',
        text: error.response?.data?.message || 'Fee assignment failed'
      })
      setTimeout(() => setMessage({ type: '', text: '' }), 5000)
    } finally {
      setAssigning(false)
    }
  }

  // Sum in paise (integer cents) rather than adding raw floats, so totals
  // never drift due to binary floating-point rounding; convert back to
  // rupees only for display.
  const toPaise = (amount) => Math.round(Number(amount || 0) * 100)
  const totalFees = fees.reduce((sum, fee) => sum + toPaise(fee.amount), 0) / 100
  const paidFees = fees.filter(f => f.status === 'Paid').reduce((sum, fee) => sum + toPaise(fee.amount), 0) / 100
  const pendingFees = totalFees - paidFees

  // Fee Details summary (Student view): derived from the same fees array and
  // the same "not Paid" definition already used above / on the Student
  // Dashboard - no separate fee business logic is introduced here.
  const unpaidFees = fees.filter(f => f.status !== 'Paid')
  const feeStatus = unpaidFees.length === 0 ? 'All Clear' : 'Unpaid'
  const nextDueDate = unpaidFees
    .map(f => f.dueDate)
    .filter(Boolean)
    .sort()[0] || null

  if (loading) {
    return <LoadingSpinner />
  }


  return (
    <div className="container py-5 fade-in-up">
      <BackToDashboardButton onClick={handleBack} />

      <div className="d-flex justify-content-between align-items-center mb-5">
        <h1 className="fw-bold text-dark">
          <i className="bi bi-cash-coin text-warning me-3"></i>
          Fee Management
        </h1>
        {user?.role === 'Admin' && (
          <div className="d-flex gap-2">
            <button className="btn btn-warning text-white shadow-sm hover-glow px-4 rounded-pill" onClick={openModal}>
              <i className="bi bi-plus-circle-fill me-2"></i>Add Fee
            </button>
            <button className="btn btn-outline-warning shadow-sm px-4 rounded-pill" onClick={openAssignModal}>
              <i className="bi bi-people-fill me-2"></i>Assign Fee by Class
            </button>
          </div>
        )}
      </div>

        {/* Summary Cards */}
        {user?.role === 'Admin' && (
          <div className="row g-3 mb-4">
            <div className="col-md-4">
              <div className="glass-panel p-4 text-center h-100">
                <div className="small text-muted text-uppercase fw-bold mb-2">Total Fees</div>
                <h3 className="fw-bold text-primary mb-0">₹{totalFees.toFixed(2)}</h3>
              </div>
            </div>
            <div className="col-md-4">
              <div className="glass-panel p-4 text-center h-100">
                <div className="small text-muted text-uppercase fw-bold mb-2">Paid Fees</div>
                <h3 className="fw-bold text-success mb-0">₹{paidFees.toFixed(2)}</h3>
              </div>
            </div>
            <div className="col-md-4">
              <div className="glass-panel p-4 text-center h-100">
                <div className="small text-muted text-uppercase fw-bold mb-2">Pending Fees</div>
                <h3 className="fw-bold text-danger mb-0">₹{pendingFees.toFixed(2)}</h3>
              </div>
            </div>
          </div>
        )}

        {/* Fee Details Summary - Student view */}
        {user?.role === 'Student' && (
          <div className="row g-3 mb-4">
            <div className="col-6 col-md-3">
              <div className="glass-panel p-4 text-center h-100">
                <div className="small text-muted text-uppercase fw-bold mb-2">Total Fee</div>
                <h4 className="fw-bold text-primary mb-0">₹{totalFees.toFixed(2)}</h4>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="glass-panel p-4 text-center h-100">
                <div className="small text-muted text-uppercase fw-bold mb-2">Paid Amount</div>
                <h4 className="fw-bold text-success mb-0">₹{paidFees.toFixed(2)}</h4>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="glass-panel p-4 text-center h-100">
                <div className="small text-muted text-uppercase fw-bold mb-2">Pending Amount</div>
                <h4 className="fw-bold text-danger mb-0">₹{pendingFees.toFixed(2)}</h4>
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="glass-panel p-4 text-center h-100">
                <div className="small text-muted text-uppercase fw-bold mb-2">Fee Status</div>
                <h4 className={`fw-bold mb-0 ${feeStatus === 'Unpaid' ? 'text-warning' : 'text-success'}`}>{feeStatus}</h4>
                {feeStatus !== 'All Clear' && nextDueDate && (
                  <div className="small text-muted mt-1">Next due: {nextDueDate}</div>
                )}
              </div>
            </div>
          </div>
        )}

        <AlertMessage message={message} onClose={() => setMessage({ type: '', text: '' })} />

        <div className="glass-panel p-4">
          <div className="table-responsive">
            <table className="table modern-table mb-0">
              <thead>
                <tr>
                  {user?.role === 'Admin' && <th>Student</th>}
                  <th>Fee Type</th>
                  <th>Amount</th>
                  <th>Due Date</th>
                  <th>Paid Date</th>
                  <th>Status</th>
                  {user?.role === 'Admin' && <th className="text-end">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {fees.length > 0 ? (
                  fees.map((fee) => (
                    <tr key={fee.feeId}>
                      {user?.role === 'Admin' && <td className="fw-medium">{fee.studentName || '-'}</td>}
                      <td>{fee.feeType}</td>
                      <td>₹{Number(fee.amount || 0).toFixed(2)}</td>
                      <td className="small">{fee.dueDate}</td>
                      <td className="small">{fee.paidDate || '-'}</td>
                      <td>
                        <span className={`badge rounded-pill border px-3 ${fee.status === 'Paid' ? 'bg-success-subtle text-success border-success-subtle' : 'bg-warning-subtle text-warning border-warning-subtle'}`}>
                          {fee.status}
                        </span>
                      </td>
                      {user?.role === 'Admin' && (
                        <td className="text-end">
                          <button
                            className="btn btn-sm btn-outline-warning border-0 me-2"
                            onClick={() => handleEdit(fee)}
                            title="Edit"
                          >
                            <i className="bi bi-pencil-fill fs-5"></i>
                          </button>
                          <button
                            className="btn btn-sm btn-outline-danger border-0"
                            onClick={() => handleDeleteClick(fee)}
                            title="Delete"
                          >
                            <i className="bi bi-trash3-fill fs-5"></i>
                          </button>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={user?.role === 'Admin' ? 7 : 5} className="text-center py-5 text-muted">
                      <i className="bi bi-cash-stack fs-1 d-block mb-3 opacity-25"></i>
                      No fee records found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal */}
        {showModal && user?.role === 'Admin' && (
          <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)' }}>
            <div className="modal-dialog modal-dialog-centered modal-lg">
              <div className="modal-content glass-modal border-0 shadow-lg">
                <div className="modal-header border-0 pb-0">
                  <h5 className="modal-title fw-bold">
                    <i className="bi bi-cash-coin text-warning me-2"></i>
                    {editingFee ? 'Edit Fee' : 'Add New Fee'}
                  </h5>
                  <button type="button" className="btn-close" onClick={closeModal}></button>
                </div>
                <form onSubmit={handleSubmit}>
                  <div className="modal-body p-4">
                    <div className="mb-3">
                      <RequiredLabel htmlFor="fee-student" className="form-label small text-muted text-uppercase fw-bold" required>Student</RequiredLabel>
                      <select
                        id="fee-student"
                        className="form-select border-0 bg-light shadow-sm"
                        value={formData.studentId}
                        onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                        required
                      >
                        <option value="">Select Student</option>
                        {students.map((student) => (
                          <option key={student.studentId} value={student.studentId}>
                            {student.username} - {student.rollNo} ({student.className})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <RequiredLabel htmlFor="fee-type" className="form-label small text-muted text-uppercase fw-bold">Fee Type</RequiredLabel>
                        <select
                          id="fee-type"
                          className="form-select border-0 bg-light shadow-sm"
                          value={formData.feeType}
                          onChange={(e) => setFormData({ ...formData, feeType: e.target.value })}
                          required
                        >
                          <option value="Tuition">Tuition</option>
                          <option value="Library">Library</option>
                          <option value="Sports">Sports</option>
                          <option value="Laboratory">Laboratory</option>
                          <option value="Transport">Transport</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div className="col-md-6 mb-3">
                        <RequiredLabel htmlFor="fee-amount" className="form-label small text-muted text-uppercase fw-bold" required>Amount</RequiredLabel>
                        <input
                          id="fee-amount"
                          type="number"
                          className="form-control border-0 bg-light shadow-sm"
                          value={formData.amount}
                          onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                          step="0.01"
                          min="0.01"
                          required
                        />
                      </div>
                    </div>
                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <RequiredLabel htmlFor="fee-due-date" className="form-label small text-muted text-uppercase fw-bold" required>Due Date</RequiredLabel>
                        <input
                          id="fee-due-date"
                          type="date"
                          className="form-control border-0 bg-light shadow-sm"
                          value={formData.dueDate}
                          onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-md-6 mb-3">
                        <RequiredLabel htmlFor="fee-paid-date" className="form-label small text-muted text-uppercase fw-bold" required={formData.status === 'Paid'}>Paid Date</RequiredLabel>
                        <input
                          id="fee-paid-date"
                          type="date"
                          className="form-control border-0 bg-light shadow-sm"
                          value={formData.paidDate}
                          onChange={(e) => setFormData({ ...formData, paidDate: e.target.value })}
                          required={formData.status === 'Paid'}
                        />
                      </div>
                    </div>
                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <RequiredLabel htmlFor="fee-status" className="form-label small text-muted text-uppercase fw-bold">Status</RequiredLabel>
                        <select
                          id="fee-status"
                          className="form-select border-0 bg-light shadow-sm"
                          value={formData.status}
                          onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                          required
                        >
                          <option value="Unpaid">Unpaid</option>
                          <option value="Paid">Paid</option>
                        </select>
                      </div>
                    </div>
                    <div className="mb-3">
                      <RequiredLabel htmlFor="fee-remarks" className="form-label small text-muted text-uppercase fw-bold">Remarks</RequiredLabel>
                      <textarea
                        id="fee-remarks"
                        className="form-control border-0 bg-light shadow-sm"
                        value={formData.remarks}
                        onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                        rows="3"
                      ></textarea>
                    </div>
                  </div>
                  <div className="modal-footer border-0 pt-0">
                    <button type="button" className="btn btn-link text-muted text-decoration-none" onClick={closeModal} disabled={saving}>Cancel</button>
                    <button type="submit" className="btn btn-warning text-white px-4 rounded-pill shadow-sm" disabled={saving}>
                      {saving ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                          {editingFee ? 'Updating...' : 'Creating...'}
                        </>
                      ) : (
                        editingFee ? 'Update' : 'Create'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Assign Fee by Class Modal (new, additive workflow) */}
        {showAssignModal && user?.role === 'Admin' && (
          <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)' }}>
            <div className="modal-dialog modal-dialog-centered modal-lg">
              <div className="modal-content glass-modal border-0 shadow-lg">
                <div className="modal-header border-0 pb-0">
                  <h5 className="modal-title fw-bold">
                    <i className="bi bi-people-fill text-warning me-2"></i>
                    Assign Fee by Class
                  </h5>
                  <button type="button" className="btn-close" onClick={closeAssignModal}></button>
                </div>
                <form onSubmit={handleAssignSubmit}>
                  <div className="modal-body p-4">
                    <div className="mb-3">
                      <RequiredLabel htmlFor="assign-fee-class" className="form-label small text-muted text-uppercase fw-bold" required>Class</RequiredLabel>
                      <select
                        id="assign-fee-class"
                        className="form-select border-0 bg-light shadow-sm"
                        value={assignFormData.className}
                        onChange={(e) => setAssignFormData({ ...assignFormData, className: e.target.value })}
                        required
                      >
                        <option value="">Select Class</option>
                        {classes.map((className) => (
                          <option key={className} value={className}>{className}</option>
                        ))}
                      </select>
                    </div>
                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <RequiredLabel htmlFor="assign-fee-type" className="form-label small text-muted text-uppercase fw-bold">Fee Type</RequiredLabel>
                        <select
                          id="assign-fee-type"
                          className="form-select border-0 bg-light shadow-sm"
                          value={assignFormData.feeType}
                          onChange={(e) => setAssignFormData({ ...assignFormData, feeType: e.target.value })}
                          required
                        >
                          <option value="Tuition">Tuition</option>
                          <option value="Library">Library</option>
                          <option value="Sports">Sports</option>
                          <option value="Laboratory">Laboratory</option>
                          <option value="Transport">Transport</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div className="col-md-6 mb-3">
                        <RequiredLabel htmlFor="assign-fee-amount" className="form-label small text-muted text-uppercase fw-bold" required>Amount</RequiredLabel>
                        <input
                          id="assign-fee-amount"
                          type="number"
                          className="form-control border-0 bg-light shadow-sm"
                          value={assignFormData.amount}
                          onChange={(e) => setAssignFormData({ ...assignFormData, amount: e.target.value })}
                          step="0.01"
                          min="0.01"
                          required
                        />
                      </div>
                    </div>
                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <RequiredLabel htmlFor="assign-fee-due-date" className="form-label small text-muted text-uppercase fw-bold" required>Due Date</RequiredLabel>
                        <input
                          id="assign-fee-due-date"
                          type="date"
                          className="form-control border-0 bg-light shadow-sm"
                          value={assignFormData.dueDate}
                          onChange={(e) => setAssignFormData({ ...assignFormData, dueDate: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-md-6 mb-3">
                        <RequiredLabel htmlFor="assign-fee-paid-date" className="form-label small text-muted text-uppercase fw-bold" required={assignFormData.status === 'Paid'}>Paid Date</RequiredLabel>
                        <input
                          id="assign-fee-paid-date"
                          type="date"
                          className="form-control border-0 bg-light shadow-sm"
                          value={assignFormData.paidDate}
                          onChange={(e) => setAssignFormData({ ...assignFormData, paidDate: e.target.value })}
                          required={assignFormData.status === 'Paid'}
                        />
                      </div>
                    </div>
                    <div className="row">
                      <div className="col-md-6 mb-3">
                        <RequiredLabel htmlFor="assign-fee-status" className="form-label small text-muted text-uppercase fw-bold">Status</RequiredLabel>
                        <select
                          id="assign-fee-status"
                          className="form-select border-0 bg-light shadow-sm"
                          value={assignFormData.status}
                          onChange={(e) => setAssignFormData({ ...assignFormData, status: e.target.value })}
                          required
                        >
                          <option value="Unpaid">Unpaid</option>
                          <option value="Paid">Paid</option>
                        </select>
                      </div>
                    </div>
                    <div className="mb-3">
                      <RequiredLabel htmlFor="assign-fee-remarks" className="form-label small text-muted text-uppercase fw-bold">Remarks</RequiredLabel>
                      <textarea
                        id="assign-fee-remarks"
                        className="form-control border-0 bg-light shadow-sm"
                        value={assignFormData.remarks}
                        onChange={(e) => setAssignFormData({ ...assignFormData, remarks: e.target.value })}
                        rows="3"
                      ></textarea>
                    </div>
                    <div className="small text-muted">
                      <i className="bi bi-info-circle me-1"></i>
                      This creates the fee for every student currently in the selected class. Students who already have a matching fee (same type and due date) are skipped, not duplicated.
                    </div>
                  </div>
                  <div className="modal-footer border-0 pt-0">
                    <button type="button" className="btn btn-link text-muted text-decoration-none" onClick={closeAssignModal} disabled={assigning}>Cancel</button>
                    <button type="submit" className="btn btn-warning text-white px-4 rounded-pill shadow-sm" disabled={assigning}>
                      {assigning ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                          Assigning...
                        </>
                      ) : (
                        'Assign Fee'
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Assign Fee by Class - Result Summary Modal */}
        {showAssignResultModal && assignResult && (
          <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(5px)' }}>
            <div className="modal-dialog modal-dialog-centered modal-lg">
              <div className="modal-content glass-modal border-0 shadow-lg">
                <div className="modal-header border-0 pb-0">
                  <h5 className="modal-title fw-bold">
                    <i className="bi bi-check-circle-fill text-success me-2"></i>
                    Assignment Summary{assignResult.className ? ` - ${assignResult.className}` : ''}
                  </h5>
                  <button type="button" className="btn-close" onClick={closeAssignResultModal}></button>
                </div>
                <div className="modal-body p-4">
                  <div className="row g-3 mb-4">
                    <div className="col-4">
                      <div className="glass-panel p-3 text-center h-100">
                        <div className="small text-muted text-uppercase fw-bold mb-1">Matched Students</div>
                        <h4 className="fw-bold text-primary mb-0">{assignResult.totalStudents}</h4>
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="glass-panel p-3 text-center h-100">
                        <div className="small text-muted text-uppercase fw-bold mb-1">Fees Created</div>
                        <h4 className="fw-bold text-success mb-0">{assignResult.assignedCount}</h4>
                      </div>
                    </div>
                    <div className="col-4">
                      <div className="glass-panel p-3 text-center h-100">
                        <div className="small text-muted text-uppercase fw-bold mb-1">Skipped (Duplicates)</div>
                        <h4 className="fw-bold text-warning mb-0">{assignResult.skippedDuplicateCount}</h4>
                      </div>
                    </div>
                  </div>

                  {assignResult.failedCount > 0 && (
                    <div className="alert alert-danger">
                      {assignResult.failedCount} student(s) could not be assigned a fee. See details below.
                    </div>
                  )}

                  {assignResult.results?.some(r => r.outcome !== 'ASSIGNED') && (
                    <div className="table-responsive" style={{ maxHeight: '260px', overflowY: 'auto' }}>
                      <table className="table table-sm modern-table mb-0">
                        <thead>
                          <tr>
                            <th>Roll No</th>
                            <th>Student</th>
                            <th>Outcome</th>
                            <th>Reason</th>
                          </tr>
                        </thead>
                        <tbody>
                          {assignResult.results
                            .filter(r => r.outcome !== 'ASSIGNED')
                            .map((r) => (
                              <tr key={r.studentId}>
                                <td className="small">{r.rollNo || '-'}</td>
                                <td className="small">{r.studentName || '-'}</td>
                                <td>
                                  <span className={`badge rounded-pill border px-3 ${r.outcome === 'FAILED' ? 'bg-danger-subtle text-danger border-danger-subtle' : 'bg-warning-subtle text-warning border-warning-subtle'}`}>
                                    {r.outcome === 'FAILED' ? 'Failed' : 'Duplicate'}
                                  </span>
                                </td>
                                <td className="small">{r.message}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
                <div className="modal-footer border-0 pt-0">
                  <button type="button" className="btn btn-warning text-white px-4 rounded-pill shadow-sm" onClick={closeAssignResultModal}>Close</button>
                </div>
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
                  <i className="bi bi-trash3-fill text-danger display-4 mb-3 d-block"></i>
                  <h4 className="fw-bold mb-2">Delete Fee Record?</h4>
                  <p className="text-muted mb-4">
                    This will permanently remove the <strong>{feeToDelete?.feeType}</strong> fee record
                    {feeToDelete?.studentName ? <> for <strong>{feeToDelete.studentName}</strong></> : null}. This cannot be undone.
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

export default FeeManagement
