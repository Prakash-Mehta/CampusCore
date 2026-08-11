import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Home = () => {
  const { user } = useAuth()

  const getDashboardLink = () => {
    if (!user) return '/login'
    switch (user.role) {
      case 'Admin':
        return '/admin/dashboard'
      case 'Teacher':
        return '/teacher/dashboard'
      case 'Student':
        return '/student/dashboard'
      default:
        return '/login'
    }
  }

  const features = [
    {
      icon: 'bi-calendar-check',
      title: 'Attendance Management',
      text: 'Simple daily attendance tracking with automatic notifications for absences.'
    },
    {
      icon: 'bi-graph-up',
      title: 'Academic Records',
      text: 'Results and report cards, uploaded by teachers and viewable anytime by students.'
    },
    {
      icon: 'bi-bell',
      title: 'Smart Notifications',
      text: 'Email alerts keep students and families up to date on important changes.'
    },
    {
      icon: 'bi-shield-check',
      title: 'Secure Access',
      text: 'Role-based access with JWT authentication, so everyone sees only what they should.'
    },
    {
      icon: 'bi-people',
      title: 'User Management',
      text: 'One system for admins, teachers and students, each with a tailored dashboard.'
    },
    {
      icon: 'bi-cash-coin',
      title: 'Fee Management',
      text: 'Track fee assignments and payment status without spreadsheets.'
    }
  ]

  return (
    <div className="home-page cc-page">
      {/* Hero */}
      <section className="cc-hero">
        <div className="container">
          <div className="cc-hero-grid">
            <div className="cc-hero-copy">
              <span className="cc-eyebrow">Student Information System</span>
              <h1 className="cc-hero-title">
                Everything your campus runs on, <em>in one place.</em>
              </h1>
              <p className="cc-hero-lead">
                CampusCore brings admissions, attendance, academic records and fees
                together in a single portal — built for admins, teachers and students alike.
              </p>
              <div className="cc-hero-actions">
                {!user ? (
                  <>
                    <Link to="/admission" className="cc-btn-gold">
                      <i className="bi bi-file-earmark-person me-2"></i>Apply for Admission
                    </Link>
                    <Link to="/login" className="cc-btn-ghost-light">
                      <i className="bi bi-box-arrow-in-right me-2"></i>Sign In
                    </Link>
                  </>
                ) : (
                  <Link to={getDashboardLink()} className="cc-btn-gold">
                    <i className="bi bi-speedometer2 me-2"></i>Go to Dashboard
                  </Link>
                )}
              </div>
            </div>

            <div className="cc-hero-panel">
              <div className="cc-admit-card" aria-hidden="true">
                <div className="cc-admit-card-top">
                  <span className="cc-admit-card-brand">
                    <i className="bi bi-mortarboard-fill"></i> CampusCore
                  </span>
                  <span className="cc-admit-card-tag">Student ID</span>
                </div>
                <div className="cc-admit-card-body">
                  <div className="cc-admit-photo">
                    <i className="bi bi-person"></i>
                  </div>
                  <div className="cc-admit-fields">
                    <div className="cc-admit-field">
                      <label>Applicant</label>
                      <span>— — — — — —</span>
                    </div>
                    <div className="cc-admit-field">
                      <label>Applied Class</label>
                      <span>— —</span>
                    </div>
                    <div className="cc-admit-field">
                      <label>Application No.</label>
                      <span>APP — — — — —</span>
                    </div>
                  </div>
                </div>
                <div className="cc-admit-card-footer">
                  Apply today — your details appear here once submitted.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="cc-section">
        <div className="container">
          <div className="cc-section-head center">
            <span className="cc-eyebrow">Key Features</span>
            <h2 className="cc-section-title">Built for the way a school actually runs</h2>
            <p className="cc-section-lead">
              A focused toolset for the day-to-day work of admissions, classrooms and records.
            </p>
          </div>
          <div className="row g-4">
            {features.map((f) => (
              <div className="col-md-6 col-lg-4" key={f.title}>
                <div className="cc-feature-card">
                  <span className="cc-feature-icon">
                    <i className={`bi ${f.icon}`}></i>
                  </span>
                  <h4>{f.title}</h4>
                  <p>{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      {!user && (
        <section className="cc-cta-band">
          <div className="container">
            <h2>Ready to get started?</h2>
            <p>Apply for admission online, or sign in if you already have an account.</p>
            <Link to="/admission" className="cc-btn-gold">
              <i className="bi bi-file-earmark-person me-2"></i>Apply for Admission
            </Link>
          </div>
        </section>
      )}
    </div>
  )
}

export default Home
