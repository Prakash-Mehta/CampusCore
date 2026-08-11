const AlertMessage = ({ message, onClose }) => {
  if (!message?.text) return null

  return (
    <div className={`alert alert-${message.type} glass-panel border-0 mb-4 fade show`} role="alert">
      <div className="d-flex align-items-center">
        <i className={`bi ${message.type === 'success' ? 'bi-check-circle-fill text-success' : 'bi-exclamation-triangle-fill text-danger'} me-3 fs-4`}></i>
        <div>{message.text}</div>
        <button type="button" className="btn-close ms-auto" onClick={onClose}></button>
      </div>
    </div>
  )
}

export default AlertMessage
