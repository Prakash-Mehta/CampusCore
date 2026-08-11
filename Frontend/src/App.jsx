import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import About from './pages/About'
import Contact from './pages/Contact'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'
import AdminDashboard from './pages/AdminDashboard'
import TeacherDashboard from './pages/TeacherDashboard'
import StudentDashboard from './pages/StudentDashboard'
import AcademicRecords from './pages/AcademicRecords'
import Attendance from './pages/Attendance'
import Results from './pages/Results'
import AdminManageStudents from './pages/AdminManageStudents'
import AdminManageTeachers from './pages/AdminManageTeachers'
import StudentProfile from './pages/StudentProfile'
import TeacherProfile from './pages/TeacherProfile'
import FeeManagement from './pages/FeeManagement'
import AdmissionForm from './pages/AdmissionForm'
import CheckAdmissionStatus from './pages/CheckAdmissionStatus'
import AdminManageAdmissions from './pages/AdminManageAdmissions'
import NotFound from './pages/NotFound'

const PrivateRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return <div className="text-center p-5"><div className="spinner-border" role="status"></div></div>
  }

  if (!user) {
    return <Navigate to="/login" />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" />
  }

  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<><Header /><Home /><Footer /></>} />
      <Route path="/about" element={<><Header /><About /><Footer /></>} />
      <Route path="/contact" element={<><Header /><Contact /><Footer /></>} />
      <Route path="/login" element={<><Header /><Login /><Footer /></>} />
      <Route path="/register" element={<><Header /><Register /><Footer /></>} />
      <Route path="/forgot-password" element={<><Header /><ForgotPassword /><Footer /></>} />
      <Route path="/reset-password" element={<><Header /><ResetPassword /><Footer /></>} />
      <Route path="/admission" element={<><Header /><AdmissionForm /><Footer /></>} />
      <Route path="/admission/status" element={<><Header /><CheckAdmissionStatus /><Footer /></>} />

      <Route
        path="/admin/dashboard"
        element={
          <PrivateRoute allowedRoles={['Admin']}>
            <><Header /><AdminDashboard /><Footer /></>
          </PrivateRoute>
        }
      />

      <Route
        path="/teacher/dashboard"
        element={
          <PrivateRoute allowedRoles={['Teacher', 'Admin']}>
            <><Header /><TeacherDashboard /><Footer /></>
          </PrivateRoute>
        }
      />

      <Route
        path="/student/dashboard"
        element={
          <PrivateRoute allowedRoles={['Student']}>
            <><Header /><StudentDashboard /><Footer /></>
          </PrivateRoute>
        }
      />

      <Route
        path="/student/academic-records"
        element={
          <PrivateRoute allowedRoles={['Student']}>
            <><Header /><AcademicRecords /><Footer /></>
          </PrivateRoute>
        }
      />

      {/* Legacy paths kept so existing links (e.g. StudentDashboard's quick-access
          cards) keep working — they redirect into the merged Academic Records
          page, deep-linked to the matching tab. */}
      <Route path="/student/attendance" element={<Navigate to="/student/academic-records?tab=attendance" replace />} />
      <Route path="/student/results" element={<Navigate to="/student/academic-records?tab=results" replace />} />

      <Route
        path="/attendance"
        element={
          <PrivateRoute allowedRoles={['Teacher']}>
            <><Header /><Attendance /><Footer /></>
          </PrivateRoute>
        }
      />

      <Route
        path="/results"
        element={
          <PrivateRoute allowedRoles={['Teacher']}>
            <><Header /><Results /><Footer /></>
          </PrivateRoute>
        }
      />

      <Route
        path="/admin/students"
        element={
          <PrivateRoute allowedRoles={['Admin']}>
            <><Header /><AdminManageStudents /><Footer /></>
          </PrivateRoute>
        }
      />

      <Route
        path="/admin/teachers"
        element={
          <PrivateRoute allowedRoles={['Admin']}>
            <><Header /><AdminManageTeachers /><Footer /></>
          </PrivateRoute>
        }
      />

      <Route
        path="/student/profile/:studentId?"
        element={
          <PrivateRoute>
            <><Header /><StudentProfile /><Footer /></>
          </PrivateRoute>
        }
      />

      <Route
        path="/teacher/profile/:teacherId?"
        element={
          <PrivateRoute allowedRoles={['Teacher']}>
            <><Header /><TeacherProfile /><Footer /></>
          </PrivateRoute>
        }
      />

      <Route
        path="/fees"
        element={
          <PrivateRoute allowedRoles={['Admin', 'Student']}>
            <><Header /><FeeManagement /><Footer /></>
          </PrivateRoute>
        }
      />

      <Route
        path="/admin/admissions"
        element={
          <PrivateRoute allowedRoles={['Admin']}>
            <><Header /><AdminManageAdmissions /><Footer /></>
          </PrivateRoute>
        }
      />

      {/* Catch-all: any URL that doesn't match a route above, for both
          authenticated and unauthenticated users. Must stay last. */}
      <Route path="*" element={<><Header /><NotFound /><Footer /></>} />
    </Routes>
  )
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  )
}

export default App

