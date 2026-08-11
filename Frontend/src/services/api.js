import axios from 'axios'

// Base URL is read from the Vite env var so production only needs a .env
// change; falls back to the existing localhost dev URL when unset.
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:9090/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 5000
})


api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)


api.interceptors.response.use(
  (response) => response,
  (error) => {
    // A 401 from /auth/login itself just means "wrong credentials" - that's
    // handled inline by AuthContext.login()'s catch block. The global
    // redirect below is for an expired/invalid session on an already-
    // authenticated request, so it must not fire here: a window.location
    // reload at this point would wipe out the login form before the user
    // ever sees the "Invalid credentials" message.
    const isLoginRequest = error.config?.url?.includes('/auth/login')
    if (error.response?.status === 401 && !isLoginRequest) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api

