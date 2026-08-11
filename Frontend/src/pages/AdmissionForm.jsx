import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useFormChange } from "../hooks/useFormChange";
import RequiredLabel from "../components/RequiredLabel";
import {
  isValidEmail,
  isValidPhone,
  EMAIL_ERROR_MESSAGE,
  PHONE_ERROR_MESSAGE,
  PHONE_HTML_PATTERN,
} from "../utils/validation";

// Base64 image for the side card
const admissionDataUrl =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAANUAAADt..."; // truncated for brevity

const AdmissionForm = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [errors, setErrors] = useState({});
  const [applicationNumber, setApplicationNumber] = useState("");
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    dateOfBirth: "",
    gender: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    appliedClass: "",
    academicYear: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
    fatherName: "",
    fatherOccupation: "",
    fatherPhone: "",
    fatherEmail: "",
    motherName: "",
    motherOccupation: "",
    motherPhone: "",
    motherEmail: "",
    guardianName: "",
    guardianRelation: "",
    guardianPhone: "",
    previousSchool: "",
    previousClass: "",
    previousMarks: "",
  });

  const handleChange = useFormChange(formData, setFormData);

  const validateForm = () => {
  const newErrors = {};

  if (!formData.firstName.trim()) {
    newErrors.firstName = "First name is required";
  } else if (!/^[A-Za-z ]+$/.test(formData.firstName)) {
    newErrors.firstName = "First name must contain only letters";
  }

  if (!formData.lastName.trim()) {
    newErrors.lastName = "Last name is required";
  } else if (!/^[A-Za-z ]+$/.test(formData.lastName)) {
    newErrors.lastName = "Last name must contain only letters";
  }

  if (!formData.gender) {
    newErrors.gender = "Gender is required";
  }

  if (!formData.dateOfBirth) {
    newErrors.dateOfBirth = "Date of birth is required";
  } else {
    const dob = new Date(formData.dateOfBirth);
    const age = new Date().getFullYear() - dob.getFullYear();
    if (age < 5) {
      newErrors.dateOfBirth = "Student must be at least 5 years old";
    }
  }

   if (!formData.email.trim()) {
    newErrors.email = "Email is required";
  } else if (!isValidEmail(formData.email)) {
    newErrors.email = EMAIL_ERROR_MESSAGE;
  }

  if (!formData.phone.trim()) {
    newErrors.phone = "Phone number is required";
  } else if (!isValidPhone(formData.phone)) {
    newErrors.phone = PHONE_ERROR_MESSAGE;
  }

  if (!formData.address.trim()) {
    newErrors.address = "Address is required";
  } else if (formData.address.length < 10) {
    newErrors.address = "Address must be at least 10 characters";
  }

  if (!formData.city.trim()) {
    newErrors.city = "City is required";
  } else if (!/^[A-Za-z\s]+$/.test(formData.city)) {
    newErrors.city = "City must contain only letters";
  }

  if (!formData.state.trim()) {
    newErrors.state = "State is required";
  } else if (!/^[A-Za-z\s]+$/.test(formData.state)) {
    newErrors.state = "State must contain only letters";
  }

  if (!formData.pincode.trim()) {
    newErrors.pincode = "Pincode is required";
  } else if (!/^\d{6}$/.test(formData.pincode)) {
    newErrors.pincode = "Pincode must be exactly 6 digits";
  }
  if (!formData.appliedClass) {
    newErrors.appliedClass = "Applied class is required";
  }

  if (!/^\d{4}-\d{4}$/.test(formData.academicYear)) {
    newErrors.academicYear = "Academic year format must be YYYY-YYYY";
  }

  if (formData.previousMarks) {
    const marks = Number(formData.previousMarks);
    if (marks < 0 || marks > 100) {
      newErrors.previousMarks = "Marks must be between 0 and 100";
    }
  }

  if (!formData.fatherName.trim()) {
    newErrors.fatherName = "Father name is required";
  } else if (!/^[A-Za-z ]+$/.test(formData.fatherName)) {
    newErrors.fatherName = "Father name must contain only letters";
  }

  if (!formData.fatherOccupation.trim()) {
    newErrors.fatherOccupation = "Father occupation is required";
  }

   if (!formData.motherName.trim()) {
    newErrors.motherName = "Mother name is required";
  } else if (!/^[A-Za-z ]+$/.test(formData.motherName)) {
    newErrors.motherName = "Mother name must contain only letters";
  }

  if (!formData.motherOccupation.trim()) {
    newErrors.motherOccupation = "Mother occupation is required";
  }

  if (!formData.fatherEmail.trim()) {
    newErrors.fatherEmail = "Father email is required";
  } else if (!isValidEmail(formData.fatherEmail)) {
    newErrors.fatherEmail = EMAIL_ERROR_MESSAGE;
  }

  if (!formData.motherEmail.trim()) {
    newErrors.motherEmail = "Mother email is required";
  } else if (!isValidEmail(formData.motherEmail)) {
    newErrors.motherEmail = EMAIL_ERROR_MESSAGE;
  }

  if (!formData.fatherPhone.trim()) {
    newErrors.fatherPhone = "Father phone is required";
  } else if (!isValidPhone(formData.fatherPhone)) {
    newErrors.fatherPhone = PHONE_ERROR_MESSAGE;
  }

  if (!formData.motherPhone.trim()) {
    newErrors.motherPhone = "Mother phone is required";
  } else if (!isValidPhone(formData.motherPhone)) {
    newErrors.motherPhone = PHONE_ERROR_MESSAGE;
  }

  // Guardian phone is optional, but if provided it must be a valid Indian mobile number.
  if (formData.guardianPhone.trim() && !isValidPhone(formData.guardianPhone)) {
    newErrors.guardianPhone = PHONE_ERROR_MESSAGE;
  }

  setErrors(newErrors);
  return Object.keys(newErrors).length === 0;
};


  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setMessage({ type: "", text: "" });

    if (!validateForm()) {
    setLoading(false);
    return;
  }
    try {
      const response = await api.post("/admission/apply", {
        ...formData,
        previousMarks: formData.previousMarks
          ? parseFloat(formData.previousMarks)
          : null,
      });

      setApplicationNumber(response.data.data.applicationNumber);
      setMessage({ type: "success", text: response.data.message });

      // Only the form fields reset automatically (so the form is ready for
      // another application) - the success message and application number
      // stay on screen until the user dismisses them with the close button.
      setTimeout(() => {
        setFormData({
          firstName: "",
          lastName: "",
          dateOfBirth: "",
          gender: "",
          email: "",
          phone: "",
          address: "",
          city: "",
          state: "",
          pincode: "",
          appliedClass: "",
          academicYear: new Date().getFullYear().toString(),
          fatherName: "",
          fatherOccupation: "",
          fatherPhone: "",
          fatherEmail: "",
          motherName: "",
          motherOccupation: "",
          motherPhone: "",
          motherEmail: "",
          guardianName: "",
          guardianRelation: "",
          guardianPhone: "",
          previousSchool: "",
          previousClass: "",
          previousMarks: "",
        });
      }, 10000);
    } catch (error) {
       if (error.response?.data?.error?.field) {
      setErrors({ [error.response.data.error.field]: error.response.data.message });
    } else {
      setMessage({
        type: "danger",
        text: error.response?.data?.message || "Submission failed",
      });
    }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admission-page cc-page">
      <div className="container py-5">
        <div className="row justify-content-center">
        <div className="col-lg-10">
          <div className="cc-section-head center" style={{ maxWidth: '100%' }}>
            <span className="cc-eyebrow">Admissions</span>
          </div>
          <div className="card shadow-sm">
            <div className="card-header bg-primary text-white text-center py-4">
              <h2 className="mb-0 h3">Online Admission Form</h2>
              <p className="mb-0 mt-2">
                Fill in all the details to apply for admission
              </p>
            </div>

            <div className="card-body p-4">
              <div className="row">
                {/* Form Section */}
                <div className="col-lg-8">
                  {message.text && (
                    <div
                      className={`alert alert-${message.type} alert-dismissible fade show`}
                      role="alert"
                    >
                      {message.text}
                      {applicationNumber && (
                        <div className="mt-2">
                          <strong>
                            Application Number: {applicationNumber}
                          </strong>
                        </div>
                      )}
                      <button
                        type="button"
                        className="btn-close"
                        onClick={() => {
                          setMessage({ type: "", text: "" });
                          setApplicationNumber("");
                        }}
                      ></button>
                    </div>
                  )}

                  <form onSubmit={handleSubmit}>
                    {/* Personal Details */}
                    <h5 className="mb-3">Personal Details</h5>
                    <div className="row mb-3">
                      <div className="col">
                        <RequiredLabel htmlFor="firstName" className="cc-form-field-label" required>First Name</RequiredLabel>
                        <input
                          type="text"
                          id="firstName"
                          name="firstName"
                          placeholder="First Name"
                          className="form-control"
                          value={formData.firstName}
                          onChange={handleChange}
                          required
                        />
                        {errors.firstName && (
                          <div className="text-danger">{errors.firstName}</div>
                        )}
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="lastName" className="cc-form-field-label" required>Last Name</RequiredLabel>
                        <input
                          type="text"
                          id="lastName"
                          name="lastName"
                          placeholder="Last Name"
                          className="form-control"
                          value={formData.lastName}
                          onChange={handleChange}
                          required
                        />
                        {errors.lastName && (
                          <div className="text-danger">{errors.lastName}</div>
                        )}
                      </div>
                    </div>

                    <div className="row mb-3">
                      <div className="col">
                        <RequiredLabel htmlFor="dateOfBirth" className="cc-form-field-label" required>Date of Birth</RequiredLabel>
                        <input
                          type="date"
                          id="dateOfBirth"
                          name="dateOfBirth"
                          className="form-control"
                          value={formData.dateOfBirth}
                          onChange={handleChange}
                          required
                        />
                        {errors.dateOfBirth && (
                          <div className="text-danger">
                            {errors.dateOfBirth}
                          </div>
                        )}
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="gender" className="cc-form-field-label" required>Gender</RequiredLabel>
                        <select
                          id="gender"
                          name="gender"
                          className="form-select"
                          value={formData.gender}
                          onChange={handleChange}
                          required
                        >
                          <option value="">Select Gender</option>
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                        {errors.gender && (
                          <div className="text-danger">{errors.gender}</div>
                        )}
                      </div>
                    </div>

                    <div className="mb-3">
                      <RequiredLabel htmlFor="email" className="cc-form-field-label" required>Email</RequiredLabel>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        placeholder="Email"
                        className="form-control"
                        value={formData.email}
                        onChange={handleChange}
                        required
                      />
                      {errors.email && (
                        <div className="text-danger">{errors.email}</div>
                      )}
                    </div>

                    <div className="mb-3">
                      <RequiredLabel htmlFor="phone" className="cc-form-field-label" required>Phone</RequiredLabel>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        placeholder="Phone"
                        className="form-control"
                        value={formData.phone}
                        onChange={handleChange}
                        pattern={PHONE_HTML_PATTERN}
                        maxLength={13}
                        title="Enter a valid Indian phone number, e.g. 9876543210 or +919876543210"
                        required
                      />
                        {errors.phone && (
                          <div className="text-danger">{errors.phone}</div>
                        )}
                    </div>

                    <div className="mb-3">
                      <RequiredLabel htmlFor="address" className="cc-form-field-label" required>Address</RequiredLabel>
                      <textarea
                        id="address"
                        name="address"
                        placeholder="Address"
                        className="form-control"
                        value={formData.address}
                        onChange={handleChange}
                        rows="3"
                        required
                      />
                      {errors.address && (
                        <div className="text-danger">{errors.address}</div>
                      )}
                    </div>

                    <div className="row mb-3">
                       <div className="col">
                        <RequiredLabel htmlFor="state" className="cc-form-field-label" required>State</RequiredLabel>
                        <input
                          type="text"
                          id="state"
                          name="state"
                          placeholder="State"
                          className="form-control"
                          value={formData.state}
                          onChange={handleChange}
                          required
                        />
                        {errors.state && (
                          <div className="text-danger">{errors.state}</div>
                        )}
                      </div>

                      <div className="col">
                        <RequiredLabel htmlFor="city" className="cc-form-field-label" required>City</RequiredLabel>
                        <input
                          type="text"
                          id="city"
                          name="city"
                          placeholder="City"
                          className="form-control"
                          value={formData.city}
                          onChange={handleChange}
                          required
                        />
                        {errors.city && (
                          <div className="text-danger">{errors.city}</div>
                        )}
                      </div>

                      <div className="col">
                        <RequiredLabel htmlFor="pincode" className="cc-form-field-label" required>Pincode</RequiredLabel>
                        <input
                          type="text"
                          id="pincode"
                          name="pincode"
                          placeholder="Pincode"
                          className="form-control"
                          value={formData.pincode}
                          onChange={handleChange}
                          required
                        />
                        {errors.pincode && (
                          <div className="text-danger">{errors.pincode}</div>
                        )}
                      </div>
                    </div>

                    {/* Academic Information */}
                    <h5 className="mb-3">Academic Information</h5>
                    <div className="row mb-3">
                      <div className="col">
                        <RequiredLabel htmlFor="appliedClass" className="cc-form-field-label" required>Applied Class</RequiredLabel>
                        <select
                          id="appliedClass"
                          name="appliedClass"
                          className="form-select"
                          value={formData.appliedClass}
                          onChange={handleChange}
                          required
                        >
                          <option value="">Select Class</option>
                          {Array.from({ length: 10 }, (_, i) => (
                            <option
                              key={i}
                              value={`${i + 1}`}
                            >{`class ${i + 1}`}</option>
                          ))}
                        </select>
                        {errors.appliedClass && (
                          <div className="text-danger">{errors.appliedClass}</div>
                        )}
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="academicYear" className="cc-form-field-label" required>Academic Year</RequiredLabel>
                        <input
                          type="text"
                          id="academicYear"
                          name="academicYear"
                          className="form-control"
                          value={formData.academicYear}
                          onChange={handleChange}
                          required
                        />
                        {errors.academicYear && (
                          <div className="text-danger">{errors.academicYear}</div>
                        )}
                      </div>
                    </div>

                    {/* Father Details */}
                    <h5 className="mb-3">Father Details</h5>
                    <div className="row mb-3">
                      <div className="col">
                        <RequiredLabel htmlFor="fatherName" className="cc-form-field-label" required>Father Name</RequiredLabel>
                        <input
                          type="text"
                          id="fatherName"
                          name="fatherName"
                          placeholder="Father Name"
                          className="form-control"
                          value={formData.fatherName}
                          onChange={handleChange}
                          required
                        />
                        {errors.fatherName && (
                          <div className="text-danger">{errors.fatherName}</div>
                        )}
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="fatherOccupation" className="cc-form-field-label" required>Father Occupation</RequiredLabel>
                        <input
                          type="text"
                          id="fatherOccupation"
                          name="fatherOccupation"
                          placeholder="Father Occupation"
                          className="form-control"
                          value={formData.fatherOccupation}
                          onChange={handleChange}
                          required
                        />
                        {errors.fatherOccupation && (
                          <div className="text-danger">{errors.fatherOccupation}</div>
                        )}
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="fatherPhone" className="cc-form-field-label" required>Father Phone</RequiredLabel>
                        <input
                          type="tel"
                          id="fatherPhone"
                          name="fatherPhone"
                          placeholder="Father Phone"
                          className="form-control"
                          value={formData.fatherPhone}
                          onChange={handleChange}
                          pattern={PHONE_HTML_PATTERN}
                          maxLength={13}
                          title="Enter a valid Indian phone number, e.g. 9876543210 or +919876543210"
                          required
                        />
                        {errors.fatherPhone && (
                          <div className="text-danger">{errors.fatherPhone}</div>
                        )}
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="fatherEmail" className="cc-form-field-label" required>Father Email</RequiredLabel>
                        <input
                          type="email"
                          id="fatherEmail"
                          name="fatherEmail"
                          placeholder="Father Email"
                          className="form-control"
                          value={formData.fatherEmail}
                          onChange={handleChange}
                          required
                        />
                        {errors.fatherEmail && (
                          <div className="text-danger">{errors.fatherEmail}</div>
                        )}
                      </div>
                    </div>

                    {/* Mother Details */}
                    <h5 className="mb-3">Mother Details</h5>
                    <div className="row mb-3">
                      <div className="col">
                        <RequiredLabel htmlFor="motherName" className="cc-form-field-label" required>Mother Name</RequiredLabel>
                        <input
                          type="text"
                          id="motherName"
                          name="motherName"
                          placeholder="Mother Name"
                          className="form-control"
                          value={formData.motherName}
                          onChange={handleChange}
                          required
                        />
                        {errors.motherName && (
                          <div className="text-danger">{errors.motherName}</div>
                        )}
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="motherOccupation" className="cc-form-field-label" required>Mother Occupation</RequiredLabel>
                        <input
                          type="text"
                          id="motherOccupation"
                          name="motherOccupation"
                          placeholder="Mother Occupation"
                          className="form-control"
                          value={formData.motherOccupation}
                          onChange={handleChange}
                          required
                        />
                        {errors.motherOccupation && (
                          <div className="text-danger">{errors.motherOccupation}</div>
                        )}
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="motherPhone" className="cc-form-field-label" required>Mother Phone</RequiredLabel>
                        <input
                          type="tel"
                          id="motherPhone"
                          name="motherPhone"
                          placeholder="Mother Phone"
                          className="form-control"
                          value={formData.motherPhone}
                          onChange={handleChange}
                          pattern={PHONE_HTML_PATTERN}
                          maxLength={13}
                          title="Enter a valid Indian phone number, e.g. 9876543210 or +919876543210"
                          required
                        />
                        {errors.motherPhone && (
                          <div className="text-danger">{errors.motherPhone}</div>
                        )}
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="motherEmail" className="cc-form-field-label" required>Mother Email</RequiredLabel>
                        <input
                          type="email"
                          id="motherEmail"
                          name="motherEmail"
                          placeholder="Mother Email"
                          className="form-control"
                          value={formData.motherEmail}
                          onChange={handleChange}
                          required
                        />
                        {errors.motherEmail && (
                          <div className="text-danger">{errors.motherEmail}</div>
                        )}
                      </div>
                    </div>

                    {/* Guardian Details */}
                    <h5 className="mb-3">Guardian Details (Optional)</h5>
                    <div className="row mb-3">
                      <div className="col">
                        <RequiredLabel htmlFor="guardianName" className="cc-form-field-label">Guardian Name</RequiredLabel>
                        <input
                          type="text"
                          id="guardianName"
                          name="guardianName"
                          placeholder="Guardian Name"
                          className="form-control"
                          value={formData.guardianName}
                          onChange={handleChange}
                        />
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="guardianRelation" className="cc-form-field-label">Guardian Relation</RequiredLabel>
                        <input
                          type="text"
                          id="guardianRelation"
                          name="guardianRelation"
                          placeholder="Guardian Relation"
                          className="form-control"
                          value={formData.guardianRelation}
                          onChange={handleChange}
                        />
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="guardianPhone" className="cc-form-field-label">Guardian Phone</RequiredLabel>
                        <input
                          type="tel"
                          id="guardianPhone"
                          name="guardianPhone"
                          placeholder="Guardian Phone"
                          className="form-control"
                          value={formData.guardianPhone}
                          onChange={handleChange}
                          pattern={PHONE_HTML_PATTERN}
                          maxLength={13}
                          title="Enter a valid Indian phone number, e.g. 9876543210 or +919876543210"
                        />
                        {errors.guardianPhone && (
                          <div className="text-danger">{errors.guardianPhone}</div>
                        )}
                      </div>
                    </div>

                    {/* Previous School */}
                    <h5 className="mb-3">Previous School (Optional)</h5>
                    <div className="row mb-3">
                      <div className="col">
                        <RequiredLabel htmlFor="previousSchool" className="cc-form-field-label">Previous School Name</RequiredLabel>
                        <input
                          type="text"
                          id="previousSchool"
                          name="previousSchool"
                          placeholder="Previous School Name"
                          className="form-control"
                          value={formData.previousSchool}
                          onChange={handleChange}
                        />
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="previousClass" className="cc-form-field-label">Previous Class</RequiredLabel>
                        <select
                          id="previousClass"
                          name="previousClass"
                          className="form-select"
                          value={formData.previousClass}
                          onChange={handleChange}
                        >
                          <option value="">Select Previous Class</option>
                          {Array.from({ length: 10 }, (_, i) => (
                            <option
                              key={i}
                              value={`${i + 1}`}
                            >{`class ${i + 1}`}</option>
                          ))}
                        </select>
                      </div>
                      <div className="col">
                        <RequiredLabel htmlFor="previousMarks" className="cc-form-field-label">Marks %</RequiredLabel>
                        <input
                          type="number"
                          id="previousMarks"
                          name="previousMarks"
                          placeholder="Marks %"
                          className="form-control"
                          value={formData.previousMarks}
                          onChange={handleChange}
                          min="0"
                          max="100"
                        />
                        {errors.previousMarks && (
                          <div className="text-danger">{errors.previousMarks}</div>
                        )}
                      </div>
                    </div>

                    {/* Submit */}
                    <div className="text-center mt-4">
                      <button
                        type="submit"
                        className="btn btn-primary btn-lg"
                        disabled={loading}
                      >
                        {loading ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2"></span>
                            Submitting...
                          </>
                        ) : (
                          <>
                            <i className="bi bi-send-check me-2"></i>Submit Application
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Side Card */}
                <div className="col-lg-4 d-none d-lg-block">
                  <div className="card h-100 shadow-sm">
                    <div className="card-body">
                      <h5 className="card-title">
                        <i className="bi bi-info-circle me-2" style={{ color: 'var(--cc-gold-text)' }}></i>
                        How to Apply
                      </h5>
                      <p className="small">
                        Fill the form and submit. You'll receive an application
                        number and follow-up details via email.
                      </p>
                      <ul className="small">
                        <li>Keep scanned copies of certificates ready.</li>
                        <li>Ensure contact details are correct.</li>
                        <li>For assistance, call +91 9876543210.</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

export default AdmissionForm;
