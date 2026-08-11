const About = () => {
  return (
    <div className="about-page cc-page">
      <section className="cc-section">
        <div className="container">
          <div className="row">
            <div className="col-lg-8 mx-auto">
              <div className="cc-section-head center" style={{ maxWidth: '100%' }}>
                <span className="cc-eyebrow">About CampusCore</span>
                <h1 className="cc-section-title" style={{ fontSize: 'clamp(2rem, 4vw, 2.6rem)' }}>
                  A simpler way to run a school
                </h1>
                <p className="cc-section-lead">
                  CampusCore is a school management system built to streamline
                  admissions, attendance, academic records and communication.
                </p>
              </div>

              <div className="card mb-4">
                <div className="card-body">
                  <h3 className="card-title h4">
                    <i className="bi bi-lightbulb me-2" style={{ color: 'var(--cc-gold-text)' }}></i>
                    Our Mission
                  </h3>
                  <p className="card-text mb-0">
                    CampusCore is designed to revolutionize school management by providing
                    a comprehensive, user-friendly platform that streamlines administrative tasks,
                    enhances communication, and improves overall educational outcomes.
                  </p>
                </div>
              </div>

              <div className="card mb-4">
                <div className="card-body">
                  <h3 className="card-title h4">
                    <i className="bi bi-trophy me-2" style={{ color: 'var(--cc-gold-text)' }}></i>
                    What We Offer
                  </h3>
                  <ul className="list-unstyled mb-0">
                    <li className="mb-2">
                      <i className="bi bi-check-circle-fill me-2 text-success"></i>
                      <strong>Attendance Management:</strong> Daily attendance tracking with automated notifications
                    </li>
                    <li className="mb-2">
                      <i className="bi bi-check-circle-fill me-2 text-success"></i>
                      <strong>Academic Records:</strong> Easy upload and access to student results
                    </li>
                    <li className="mb-2">
                      <i className="bi bi-check-circle-fill me-2 text-success"></i>
                      <strong>Role-Based Access:</strong> Secure access for Admins, Teachers, and Students
                    </li>
                    <li className="mb-2">
                      <i className="bi bi-check-circle-fill me-2 text-success"></i>
                      <strong>Notifications:</strong> Email alerts for important updates
                    </li>
                    <li>
                      <i className="bi bi-check-circle-fill me-2 text-success"></i>
                      <strong>Fee Management:</strong> Clear tracking of fee assignments and payments
                    </li>
                  </ul>
                </div>
              </div>

              <div className="card mb-4">
                <div className="card-body">
                  <h3 className="card-title h4">
                    <i className="bi bi-code-slash me-2" style={{ color: 'var(--cc-gold-text)' }}></i>
                    Technology Stack
                  </h3>
                  <div className="row">
                    <div className="col-md-6">
                      <h5 className="h6 text-uppercase" style={{ color: 'var(--cc-slate)', letterSpacing: '.04em' }}>Backend</h5>
                      <ul>
                        <li>Spring Boot</li>
                        <li>Hibernate</li>
                        <li>MySQL</li>
                        <li>JWT Authentication</li>
                      </ul>
                    </div>
                    <div className="col-md-6">
                      <h5 className="h6 text-uppercase" style={{ color: 'var(--cc-slate)', letterSpacing: '.04em' }}>Frontend</h5>
                      <ul>
                        <li>React.js</li>
                        <li>Bootstrap 5</li>
                        <li>Axios</li>
                        <li>React Router</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-body">
                  <h3 className="card-title h4">
                    <i className="bi bi-stars me-2" style={{ color: 'var(--cc-gold-text)' }}></i>
                    Our Values
                  </h3>
                  <p className="card-text mb-4">
                    Everything we build for CampusCore is guided by a few simple
                    principles that keep schools running smoothly.
                  </p>
                  <div className="row g-4">
                    <div className="col-md-6 d-flex">
                      <i className="bi bi-shield-check me-3 fs-4" style={{ color: 'var(--cc-gold-text)' }}></i>
                      <div>
                        <h5 className="h6 mb-1">Reliability</h5>
                        <p className="mb-0 text-muted">
                          A stable, secure platform schools can depend on every single day.
                        </p>
                      </div>
                    </div>
                    <div className="col-md-6 d-flex">
                      <i className="bi bi-lightning-charge-fill me-3 fs-4" style={{ color: 'var(--cc-gold-text)' }}></i>
                      <div>
                        <h5 className="h6 mb-1">Simplicity</h5>
                        <p className="mb-0 text-muted">
                          An intuitive interface that admins, teachers and students can pick up with no training.
                        </p>
                      </div>
                    </div>
                    <div className="col-md-6 d-flex">
                      <i className="bi bi-eye-fill me-3 fs-4" style={{ color: 'var(--cc-gold-text)' }}></i>
                      <div>
                        <h5 className="h6 mb-1">Transparency</h5>
                        <p className="mb-0 text-muted">
                          Clear, real-time visibility into attendance, academics and fees for everyone involved.
                        </p>
                      </div>
                    </div>
                    <div className="col-md-6 d-flex">
                      <i className="bi bi-headset me-3 fs-4" style={{ color: 'var(--cc-gold-text)' }}></i>
                      <div>
                        <h5 className="h6 mb-1">Dedicated Support</h5>
                        <p className="mb-0 text-muted">
                          Responsive help whenever a school needs it, not just during setup.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

export default About
