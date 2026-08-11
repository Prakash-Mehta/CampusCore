const BackToDashboardButton = ({ onClick }) => (
  <div className="mb-4">
    <button className="btn btn-link text-decoration-none text-muted p-0 hover-glow" onClick={onClick}>
      <i className="bi bi-arrow-left me-2"></i>Back to Dashboard
    </button>
  </div>
)

export default BackToDashboardButton
