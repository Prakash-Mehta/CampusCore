import { Link } from 'react-router-dom'

const NotFound = () => {
  return (
    <div className="container py-5">
      <div className="row">
        <div className="col-lg-6 mx-auto text-center py-5">
          <i className="bi bi-signpost-2-fill text-primary" style={{ fontSize: '72px' }}></i>
          <h1 className="fw-bold mt-4 mb-2">404</h1>
          <h4 className="mb-3">Page Not Found</h4>
          <p className="text-muted mb-4">
            The page you're looking for doesn't exist or may have been moved.
          </p>
          <Link to="/" className="btn btn-primary px-4 rounded-pill">
            <i className="bi bi-house-fill me-2"></i>Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}

export default NotFound
