// Reusable change handler for controlled form inputs that follow the
// setFormData({ ...formData, [e.target.name]: e.target.value }) pattern.
// Only wraps that exact update - forms whose change handler also runs
// extra logic (clearing a field-specific error, resetting other state,
// etc.) keep their own handler and do not use this hook.
export const useFormChange = (formData, setFormData) => (e) => {
  setFormData({ ...formData, [e.target.name]: e.target.value })
}
