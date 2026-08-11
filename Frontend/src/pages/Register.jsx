import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import RequiredLabel from "../components/RequiredLabel";
import {
  isValidEmail,
  isValidPhone,
  EMAIL_ERROR_MESSAGE,
  PHONE_ERROR_MESSAGE,
  PHONE_HTML_PATTERN,
} from "../utils/validation";

const Register = () => {
  const location = useLocation();
  // Pre-fill from CheckAdmissionStatus navigation state (if arriving via "Register Now")
  const prefill = location.state || {};

  const [formData, setFormData] = useState({
    username: "",
    password: "",
    confirmPassword: "",
    role: prefill.applicationNumber ? "Student" : "",
    email: "",
    phone: "",
    applicationNumber: prefill.applicationNumber || "",
    inviteCode: "",
  });
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();

  const navigate = useNavigate();

  // Student registration requires a verified admission — Roll Number and
  // Class come from the verified record, never typed in directly.
  const [admissionVerified, setAdmissionVerified] = useState(false);
  const [admissionInfo, setAdmissionInfo] = useState(null);
  const [verifying, setVerifying] = useState(false);

  // Teacher registration requires a verified invite code, same pattern.
  const [inviteVerified, setInviteVerified] = useState(false);
  const [inviteInfo, setInviteInfo] = useState(null);
  const [verifyingInvite, setVerifyingInvite] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setErrors({ ...errors, [e.target.name]: "" });
    if (["applicationNumber", "email", "phone"].includes(e.target.name)) {
      setAdmissionVerified(false);
      setAdmissionInfo(null);
    }
    if (["inviteCode", "email"].includes(e.target.name)) {
      setInviteVerified(false);
      setInviteInfo(null);
    }
  };

  const handleVerifyAdmission = async (e) => {
    e.preventDefault();
    if (!formData.applicationNumber || !formData.email || !formData.phone) {
      setErrors({
        ...errors,
        admission: "Application Number, Email and Phone are all required to verify.",
      });
      return;
    }
    setVerifying(true);
    setErrors({ ...errors, admission: "" });
    try {
      const res = await api.get("/admission/validate-admission", {
        params: {
          applicationNumber: formData.applicationNumber,
          email: formData.email,
          phone: formData.phone,
        },
      });
      setAdmissionVerified(true);
      setAdmissionInfo(res.data.data);
    } catch (err) {
      setAdmissionVerified(false);
      setAdmissionInfo(null);
      setErrors({
        ...errors,
        admission: err.response?.data?.message || "Admission verification failed.",
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifyInvite = async (e) => {
    e.preventDefault();
    if (!formData.inviteCode || !formData.email) {
      setErrors({
        ...errors,
        inviteCode: "Invite Code and Email are both required to verify.",
      });
      return;
    }
    setVerifyingInvite(true);
    setErrors({ ...errors, inviteCode: "" });
    try {
      const res = await api.get("/auth/validate-invite", {
        params: {
          inviteCode: formData.inviteCode,
          email: formData.email,
        },
      });
      setInviteVerified(true);
      setInviteInfo(res.data.data);
    } catch (err) {
      setInviteVerified(false);
      setInviteInfo(null);
      setErrors({
        ...errors,
        inviteCode: err.response?.data?.message || "Invite code verification failed.",
      });
    } finally {
      setVerifyingInvite(false);
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.role) newErrors.role = "Role is required";

    if (!formData.username.trim()) {
      newErrors.username = "Username is required";
    } else if (!/^[A-Za-z][A-Za-z0-9_.]*$/.test(formData.username)) {
      newErrors.username =
        "Username must start with a letter and contain only letters, numbers, _ or .";
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!isValidEmail(formData.email)) {
      newErrors.email = EMAIL_ERROR_MESSAGE;
    }

    // Required for both roles: Student registration must match the admission
    // record's phone, and Teacher registration must match the invite's phone
    // (both are mandatory server-side) — so it's mandatory here too.
    if (!formData.phone.trim()) {
      newErrors.phone = "Phone number is required";
    } else if (!isValidPhone(formData.phone)) {
      newErrors.phone = PHONE_ERROR_MESSAGE;
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (
      !/^(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{8,}$/.test(formData.password)
    ) {
      newErrors.password =
        "Password must be 8+ characters and include uppercase, lowercase & special character";
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    if (formData.role === "Student" && !admissionVerified) {
      newErrors.admission =
        "Please verify your Application Number, Email and Phone before registering.";
    }

    if (formData.role === "Teacher" && !inviteVerified) {
      newErrors.inviteCode =
        "Please verify your Invite Code and Email before registering.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setSuccess("");

    if (!validateForm()) {
      setLoading(false);
      return;
    }

    const registerData = {
      username: formData.username.trim(),
      password: formData.password,
      role: formData.role,
      email: formData.email.trim() || null,
      phone: formData.phone.trim() || null,
    };

    if (formData.role === "Student") {
      registerData.rollNo = admissionInfo?.rollNo || null;
      registerData.className = admissionInfo?.appliedClass || null;
    } else if (formData.role === "Teacher") {
      registerData.inviteCode = formData.inviteCode.trim() || null;
    }

    try {
      const result = await register(registerData);

      if (result.success && result.user) {
        // Registration successful - redirect to login
        setSuccess("Registration successful! Redirecting to login page...");
        setErrors({});

        setTimeout(() => {
          navigate("/login", { replace: true });
        }, 2000);
      } else if (result.success) {
        // Registration successful but user data not returned
        setSuccess(
          "Registration successful! Please login with your credentials.",
        );
        setTimeout(() => {
          navigate("/login", { replace: true });
        }, 2000);
      } else {
        setErrors({ api: result.message || "Registration failed" });
        setLoading(false);
      }
    } catch (err) {
      console.error("Registration error:", err);
      setErrors({ api: "Something went wrong. Please try again." });
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-bg cc-page register-page">
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-md-8 col-lg-7">
            <div className="card auth-card">
              <div className="card-body p-5">
                <div className="text-center mb-4">
                  <div className="register-icon-wrapper mb-3">
                    <i className="bi bi-person-plus-fill"></i>
                  </div>
                  <h2 className="register-title">Create Your Account</h2>
                  <p className="register-subtitle">
                    Join CampusCore to access your attendance, results, and more.
                  </p>
                </div>

                {success && (
                  <div className="alert alert-success" role="alert">
                    <i className="bi bi-check-circle-fill me-2"></i>
                    {success}
                  </div>
                )}

                {errors.api && (
                  <div className="alert alert-danger" role="alert">
                    <i className="bi bi-exclamation-triangle-fill me-2"></i>
                    {errors.api}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  {/* Role Selection - Prominent */}
                  <div className="mb-4">
                    <RequiredLabel htmlFor="role" className="form-label fw-bold" required>
                      <i className="bi bi-person-badge-fill me-2 text-primary"></i>
                      Select Your Role
                    </RequiredLabel>
                    <select
                      className={`form-select form-select-lg ${errors.role ? "is-invalid" : formData.role ? "is-selected" : ""}`}
                      id="role"
                      name="role"
                      value={formData.role}
                      onChange={handleChange}
                      required
                      disabled={!!prefill.applicationNumber}
                    >
                      <option value="">-- Please Select Your Role --</option>
                      <option value="Student">Student</option>
                      <option value="Teacher">Teacher</option>
                      {/* <option value="Admin">Admin</option> */}
                    </select>
                    {errors.role && (
                      <div className="invalid-feedback d-block">
                        {errors.role}
                      </div>
                    )}
                    {formData.role && (
                      <div className="alert alert-success mt-2 mb-0">
                        <i className="bi bi-check-circle-fill me-2"></i>
                        <strong>Selected:</strong> {formData.role} -{" "}
                        {formData.role === "Student"
                          ? "You will be able to view your attendance, results, and fees"
                          : formData.role === "Teacher"
                            ? "You will be able to mark attendance and upload results"
                            : "You will have full system access"}
                      </div>
                    )}
                    {!formData.role && !errors.role && (
                      <small className="text-muted">
                        <i className="bi bi-info-circle me-1"></i>
                        Select your role to continue with registration
                      </small>
                    )}
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <RequiredLabel htmlFor="username" className="form-label" required>
                        <i className="bi bi-person me-2"></i>Username
                      </RequiredLabel>
                      <input
                        type="text"
                        className={`form-control ${errors.username ? "is-invalid" : ""}`}
                        id="username"
                        name="username"
                        value={formData.username}
                        onChange={handleChange}
                        required
                      />
                      {errors.username && (
                        <div className="invalid-feedback d-block">
                          {errors.username}
                        </div>
                      )}
                    </div>
                    <div className="col-md-6 mb-3">
                      <RequiredLabel htmlFor="email" className="form-label" required>
                        <i className="bi bi-envelope me-2"></i>Email
                      </RequiredLabel>
                      <input
                        type="email"
                        className={`form-control ${errors.email ? "is-invalid" : ""}`}
                        id="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                      />
                      {errors.email && (
                        <div className="invalid-feedback d-block">
                          {errors.email}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <RequiredLabel htmlFor="password" className="form-label" required>
                        <i className="bi bi-lock me-2"></i>Password
                      </RequiredLabel>
                      <input
                        type="password"
                        className={`form-control ${errors.password ? "is-invalid" : ""}`}
                        id="password"
                        name="password"
                        value={formData.password}
                        onChange={handleChange}
                        required
                      />
                      {errors.password && (
                        <div className="invalid-feedback d-block">
                          {errors.password}
                        </div>
                      )}
                    </div>
                    <div className="col-md-6 mb-3">
                      <RequiredLabel htmlFor="confirmPassword" className="form-label" required>
                        <i className="bi bi-lock-fill me-2"></i>Confirm Password
                      </RequiredLabel>
                      <input
                        type="password"
                        className={`form-control ${errors.confirmPassword ? "is-invalid" : ""}`}
                        id="confirmPassword"
                        name="confirmPassword"
                        value={formData.confirmPassword}
                        onChange={handleChange}
                        required
                      />
                      {errors.confirmPassword && (
                        <div className="invalid-feedback d-block">
                          {errors.confirmPassword}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <RequiredLabel htmlFor="phone" className="form-label" required>
                        <i className="bi bi-telephone me-2"></i>Phone
                      </RequiredLabel>
                      <input
                        type="tel"
                        className={`form-control ${errors.phone ? "is-invalid" : ""}`}
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        pattern={PHONE_HTML_PATTERN}
                        maxLength={13}
                        title="Enter a valid Indian phone number, e.g. 9876543210 or +919876543210"
                        required
                      />
                      {errors.phone && (
                        <div className="invalid-feedback d-block">
                          {errors.phone}
                        </div>
                      )}
                    </div>
                  </div>

                  {formData.role === "Student" && (
                    <div className="card border mb-4">
                      <div className="card-header bg-light fw-bold">
                        <i className="bi bi-shield-check me-2 text-primary"></i>
                        Admission Verification
                      </div>
                      <div className="card-body">
                        <small className="text-muted d-block mb-3">
                          Student registration requires an approved admission.
                          Verify your Application Number, Email and Phone —
                          your Roll Number and Class will be filled in
                          automatically.
                        </small>
                        <div className="row">
                          <div className="col-md-12 mb-3">
                            <RequiredLabel htmlFor="applicationNumber" className="form-label" required>
                              <i className="bi bi-card-text me-2"></i>
                              Application Number
                            </RequiredLabel>
                            <input
                              type="text"
                              className="form-control"
                              id="applicationNumber"
                              name="applicationNumber"
                              value={formData.applicationNumber}
                              onChange={handleChange}
                              placeholder="e.g. APP00001"
                            />
                          </div>
                        </div>
                        {errors.admission && (
                          <div className="alert alert-danger py-2">
                            {errors.admission}
                          </div>
                        )}
                        {!admissionVerified ? (
                          <button
                            type="button"
                            className="btn btn-outline-primary w-100"
                            onClick={handleVerifyAdmission}
                            disabled={
                              verifying ||
                              !formData.applicationNumber ||
                              !formData.email ||
                              !formData.phone
                            }
                          >
                            {verifying ? (
                              <>
                                <span className="spinner-border spinner-border-sm me-2"></span>
                                Verifying...
                              </>
                            ) : (
                              <>
                                <i className="bi bi-shield-check me-2"></i>
                                Verify Admission
                              </>
                            )}
                          </button>
                        ) : (
                          <div className="alert alert-success mb-0">
                            <i className="bi bi-check-circle-fill me-2"></i>
                            <strong>Verified!</strong> Welcome,{" "}
                            {admissionInfo?.fullName} — Class:{" "}
                            {admissionInfo?.appliedClass} — Roll Number:{" "}
                            <strong>{admissionInfo?.rollNo}</strong>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {formData.role === "Teacher" && (
                    <div className="card border mb-4">
                      <div className="card-header bg-light fw-bold">
                        <i className="bi bi-shield-check me-2 text-primary"></i>
                        Invite Verification
                      </div>
                      <div className="card-body">
                        <small className="text-muted d-block mb-3">
                          Teacher registration requires an invite code from
                          the school admin. Verify your Invite Code against
                          the Email above before creating your account.
                        </small>
                        <div className="mb-3">
                          <RequiredLabel htmlFor="inviteCode" className="form-label" required>
                            <i className="bi bi-key-fill me-2"></i>Invite
                            Code
                          </RequiredLabel>
                          <input
                            type="text"
                            className="form-control"
                            id="inviteCode"
                            name="inviteCode"
                            value={formData.inviteCode}
                            onChange={handleChange}
                            placeholder="Code emailed to you by the school admin"
                          />
                        </div>
                        {errors.inviteCode && (
                          <div className="alert alert-danger py-2">
                            {errors.inviteCode}
                          </div>
                        )}
                        {!inviteVerified ? (
                          <button
                            type="button"
                            className="btn btn-outline-primary w-100"
                            onClick={handleVerifyInvite}
                            disabled={
                              verifyingInvite ||
                              !formData.inviteCode ||
                              !formData.email
                            }
                          >
                            {verifyingInvite ? (
                              <>
                                <span className="spinner-border spinner-border-sm me-2"></span>
                                Verifying...
                              </>
                            ) : (
                              <>
                                <i className="bi bi-shield-check me-2"></i>
                                Verify Invite Code
                              </>
                            )}
                          </button>
                        ) : (
                          <div className="alert alert-success mb-0">
                            <i className="bi bi-check-circle-fill me-2"></i>
                            <strong>Verified!</strong> Subject:{" "}
                            <strong>{inviteInfo?.subject}</strong>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary w-100 mb-3 btn-lg register-submit-btn"
                    disabled={
                      loading ||
                      !formData.role ||
                      (formData.role === "Student" && !admissionVerified) ||
                      (formData.role === "Teacher" && !inviteVerified)
                    }
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2"></span>
                        Creating your account...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-person-plus-fill me-2"></i>Create My
                        Account
                      </>
                    )}
                  </button>

                  {!formData.role && (
                    <div className="alert alert-warning mb-3">
                      <i className="bi bi-exclamation-triangle me-2"></i>
                      Please select your role above to continue
                    </div>
                  )}
                </form>

                <hr />
                <div className="text-center">
                  <p className="mb-2">
                    Already have an account?{" "}
                    <Link to="/login" className="text-decoration-none fw-bold">
                      <i className="bi bi-box-arrow-in-right me-1"></i>Login
                      Here
                    </Link>
                  </p>
                  <Link to="/login" className="btn btn-outline-secondary w-100">
                    <i className="bi bi-box-arrow-in-right me-2"></i>Go to Login
                    Page
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register