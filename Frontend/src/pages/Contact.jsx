import { useState } from 'react'
import { useFormChange } from '../hooks/useFormChange'
import RequiredLabel from '../components/RequiredLabel'

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  })
  const [submitted, setSubmitted] = useState(false)

  const handleChange = useFormChange(formData, setFormData)

  const handleSubmit = (e) => {
    e.preventDefault()
    // In a real application, this would send data to backend
    setSubmitted(true)
    setTimeout(() => setSubmitted(false), 5000)
    setFormData({ name: '', email: '', subject: '', message: '' })
  }

  return (
    <div className="contact-page cc-page">
      <section className="cc-section">
        <div className="container">
          <div className="row">
            <div className="col-lg-8 mx-auto">
              <div className="cc-section-head center" style={{ maxWidth: '100%' }}>
                <span className="cc-eyebrow">Get in Touch</span>
                <h1 className="cc-section-title" style={{ fontSize: 'clamp(2rem, 4vw, 2.6rem)' }}>
                  Contact Us
                </h1>
              </div>

              <div className="row mb-5 g-3">
                <div className="col-md-4">
                  <div className="cc-feature-card text-center h-100">
                    <span className="cc-feature-icon mx-auto">
                      <i className="bi bi-geo-alt-fill"></i>
                    </span>
                    <h4>Address</h4>
                    <p>
                      CDAC Kharghar,<br />
                      Mumbai
                    </p>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="cc-feature-card text-center h-100">
                    <span className="cc-feature-icon mx-auto">
                      <i className="bi bi-telephone-fill"></i>
                    </span>
                    <h4>Phone</h4>
                    <p>
                      +91 98765 43210<br />
                      Mon–Fri, 9am–5pm
                    </p>
                  </div>
                </div>
                <div className="col-md-4">
                  <div className="cc-feature-card text-center h-100">
                    <span className="cc-feature-icon mx-auto">
                      <i className="bi bi-envelope-fill"></i>
                    </span>
                    <h4>Email</h4>
                    <p>
                      campus.core.notifications@gmail.com
                    </p>
                  </div>
                </div>
              </div>

              <div className="card shadow-sm">
                <div className="card-body p-4">
                  <h3 className="card-title h4 mb-4">
                    <i className="bi bi-send-fill me-2" style={{ color: 'var(--cc-gold-text)' }}></i>
                    Send us a Message
                  </h3>

                  {submitted && (
                    <div className="alert alert-success alert-dismissible fade show" role="alert">
                      <i className="bi bi-check-circle-fill me-2"></i>
                      Thank you! Your message has been sent successfully.
                      <button type="button" className="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                    </div>
                  )}

                  <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                      <RequiredLabel htmlFor="name" className="form-label" required>Name</RequiredLabel>
                      <input
                        type="text"
                        className="form-control"
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <RequiredLabel htmlFor="email" className="form-label" required>Email</RequiredLabel>
                      <input
                        type="email"
                        className="form-control"
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <RequiredLabel htmlFor="subject" className="form-label" required>Subject</RequiredLabel>
                      <input
                        type="text"
                        className="form-control"
                        id="subject"
                        name="subject"
                        value={formData.subject}
                        onChange={handleChange}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <RequiredLabel htmlFor="message" className="form-label" required>Message</RequiredLabel>
                      <textarea
                        className="form-control"
                        id="message"
                        name="message"
                        rows="5"
                        value={formData.message}
                        onChange={handleChange}
                        required
                      ></textarea>
                    </div>
                    <button type="submit" className="btn btn-primary">
                      <i className="bi bi-send me-2"></i>Send Message
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Contact
