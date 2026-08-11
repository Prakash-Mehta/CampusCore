import { Link } from 'react-router-dom'

const Footer = () => {
  return (
    <footer className="footer-modern text-light py-5 mt-5">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-3 col-md-6">
            <div className="footer-brand mb-4">
              <h5 className="fw-bold mb-3">
                <i className="bi bi-mortarboard-fill me-2" style={{ color: 'var(--cc-gold-light)' }}></i>
                CampusCore
              </h5>
              <p className="mb-3">
                One portal for admissions, attendance, academics and fees.
              </p>
              <div className="social-links">
                <a href="#" className="social-link" aria-label="Facebook">
                  <i className="bi bi-facebook"></i>
                </a>
                <a href="#" className="social-link" aria-label="Twitter">
                  <i className="bi bi-twitter"></i>
                </a>
                <a href="#" className="social-link" aria-label="LinkedIn">
                  <i className="bi bi-linkedin"></i>
                </a>
                <a href="#" className="social-link" aria-label="Instagram">
                  <i className="bi bi-instagram"></i>
                </a>
              </div>
            </div>
          </div>

          <div className="col-lg-3 col-md-6">
            <h6 className="fw-semibold mb-3">Quick Links</h6>
            <ul className="list-unstyled footer-links">
              <li className="mb-2">
                <Link to="/" className="footer-link">
                  <i className="bi bi-house me-2"></i>Home
                </Link>
              </li>
              <li className="mb-2">
                <Link to="/about" className="footer-link">
                  <i className="bi bi-info-circle me-2"></i>About
                </Link>
              </li>
              <li className="mb-2">
                <Link to="/contact" className="footer-link">
                  <i className="bi bi-envelope me-2"></i>Contact
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6">
            <h6 className="fw-semibold mb-3">Admissions</h6>
            <ul className="list-unstyled footer-links">
              <li className="mb-2">
                <Link to="/admission" className="footer-link">
                  <i className="bi bi-file-earmark-person me-2"></i>Apply Now
                </Link>
              </li>
              <li className="mb-2">
                <Link to="/admission/status" className="footer-link">
                  <i className="bi bi-search me-2"></i>Check Status
                </Link>
              </li>
              <li className="mb-2">
                <Link to="/register" className="footer-link">
                  <i className="bi bi-person-plus me-2"></i>Register
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6">
            <h6 className="fw-semibold mb-3">Contact</h6>
            <div className="contact-info">
              <div className="contact-item mb-2">
                <i className="bi bi-envelope-fill me-2" style={{ color: 'var(--cc-gold-light)' }}></i>
                <a href="mailto:campus.core.notifications@gmail.com" className="footer-link">campus.core.notifications@gmail.com</a>
              </div>
              <div className="contact-item mb-2">
                <i className="bi bi-telephone-fill me-2" style={{ color: 'var(--cc-gold-light)' }}></i>
                <a href="tel:+919876543210" className="footer-link">+91 98765 43210</a>
              </div>
            </div>
          </div>
        </div>

        <hr className="my-4 border-light-subtle" />

        <div className="row align-items-center">
          <div className="col-md-6">
            <p className="mb-0">
              &copy; 2026 CampusCore. All rights reserved.
            </p>
          </div>
          <div className="col-md-6 text-md-end mt-2 mt-md-0">
            <a href="#" className="footer-link me-3">Privacy Policy</a>
            <a href="#" className="footer-link me-3">Terms of Service</a>
            <a href="#" className="footer-link">Support</a>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
