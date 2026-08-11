// Shared badge color lookups. Pure display mappings only - neither function
// computes or re-derives the underlying value, they just pick a color for
// a value that already exists (backend-supplied grade, admission status).

// Canonical grade -> Bootstrap color suffix, covering the full grade set
// produced by Result.calculateGrade() on the backend (A+, A, B+, B, C+, C, D, F).
// Use as `bg-${getGradeColor(grade)}`.
export const getGradeColor = (grade) => {
  const colors = {
    'A+': 'success', 'A': 'success',
    'B+': 'primary', 'B': 'primary',
    'C+': 'warning', 'C': 'warning',
    'D': 'danger', 'F': 'danger'
  }
  return colors[grade] || 'secondary'
}

// Canonical admission status -> full badge class string (subtle bg + text +
// border color, matching Bootstrap 5.3's "subtle" badge convention). Use as
// `badge rounded-pill border px-3 ${getAdmissionStatusBadge(status)}`.
export const getAdmissionStatusBadge = (status) => {
  const badges = {
    'Pending': 'bg-warning-subtle text-warning border-warning-subtle',
    'Approved': 'bg-success-subtle text-success border-success-subtle',
    'Rejected': 'bg-danger-subtle text-danger border-danger-subtle',
    'Under Review': 'bg-info-subtle text-info border-info-subtle'
  }
  return badges[status] || 'bg-light text-muted border-light'
}
