// Shared required-field label. Renders a <label> with an optional red asterisk
// so every form can show/hide the "required" indicator the same way instead of
// hand-typing "*" into label strings (see components/AlertMessage.jsx,
// components/LoadingSpinner.jsx, utils/validation.js for the same shared-piece pattern).
//
// Usage:
//   <RequiredLabel htmlFor="email" required>Email</RequiredLabel>
//   <RequiredLabel htmlFor="qualification">Qualification</RequiredLabel>   // optional field, no asterisk
//   <RequiredLabel htmlFor="subject" required={!editingTeacher}>Subject</RequiredLabel>  // conditional
//
// className defaults to Bootstrap's "form-label" (used by most forms) but can be
// overridden so this drops into the other label styles already in the codebase
// (AdmissionForm.jsx's "cc-form-field-label", the plain unstyled <label>s in the
// admin modals, or a <td>-based layout like StudentProfile.jsx) without a markup rewrite.
const RequiredLabel = ({ htmlFor, required = false, className = 'form-label', children }) => {
  return (
    <label className={className} htmlFor={htmlFor}>
      {children}
      {required && (
        <span className="required-asterisk" aria-hidden="true">
          {' '}*
        </span>
      )}
      {required && <span className="visually-hidden"> (required)</span>}
    </label>
  )
}

export default RequiredLabel
