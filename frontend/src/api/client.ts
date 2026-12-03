import axios, { AxiosError, type AxiosInstance } from "axios"

// Base URL of the FastAPI backend. Set VITE_API_URL in your Vercel project.
// TODO: confirm the deployed backend URL.
const baseURL = import.meta.env.VITE_API_URL || "http://localhost:8000"

// In-memory token store (not localStorage, per requirements).
// The AuthContext is the source of truth; we mirror the token here so the
// axios interceptor can attach it without a React dependency.
let authToken: string | null = null

export function setAuthToken(token: string | null) {
  authToken = token
}

// Callback invoked when a 401 is received, wired up by AuthContext to log out
// and redirect to the login screen.
let onUnauthorized: (() => void) | null = null

export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler
}

export const api: AxiosInstance = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
})

// Attach JWT to every request.
api.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`
  }
  return config
})

// Handle 401s globally: clear token and notify the app to redirect to login.
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      setAuthToken(null)
      onUnauthorized?.()
    }
    return Promise.reject(error)
  },
)

// Normalize an axios error into a human-readable message for UI display.

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as {
      detail?: string | Array<{
        loc?: (string | number)[]
        msg?: string
      }>
      message?: string
    } | undefined

    if (Array.isArray(data?.detail)) {
      return data.detail
        .map((item) => {
          const field = item.loc?.[item.loc.length - 1]
          if (field === "password") {
            return "Password must be at least 8 characters long."
          }
          return item.msg || "Invalid input."
        })
        .join(" ")
    }

    if (typeof data?.detail === "string") return data.detail
    if (typeof data?.message === "string") return data.message

    return error.message || "Something went wrong."
  }

  if (error instanceof Error) return error.message
  return "An unexpected error occurred."
}

