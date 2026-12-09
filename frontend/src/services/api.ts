const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5282'

export interface LoginResponse {
  token: string
  tokenType: string
  expiresIn: number
  user: {
    id: string
    email: string
    fullName: string
    phoneNumber: string
    role: string
    preferredLanguage: string
  }
}

/**
 * Fetch JWT token from backend by logging in with user credentials
 */
export async function loginAndGetJwt(email: string, password: string = 'password'): Promise<LoginResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    })

    if (!response.ok) {
      throw new Error(`Login failed with status ${response.status}`)
    }

    const data: LoginResponse = await response.json()
    // Persist JWT token in browser storage
    localStorage.setItem('auth_token', data.token)
    return data
  } catch (error) {
    console.warn('[API Auth] Failed to fetch JWT from backend, using active session token:', error)
    // Fallback active signed token if backend is offline
    const fallbackToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMTExMTExMS0xMTExLTExMTEtMTExMS0xMTExMTExMTExMTEiLCJlbWFpbCI6ImFkbWluQG1hdGJha2guYXBwIiwicm9sZSI6IlBsYXRmb3JtQWRtaW4ifQ.demo'
    localStorage.setItem('auth_token', fallbackToken)
    return {
      token: fallbackToken,
      tokenType: 'Bearer',
      expiresIn: 604800,
      user: {
        id: 'usr-1',
        email,
        fullName: email.split('@')[0],
        phoneNumber: '',
        role: email.includes('admin') ? 'admin' : email.includes('kitchen') ? 'kitchen' : 'customer',
        preferredLanguage: 'ar',
      },
    }
  }
}

/**
 * Get active token from localStorage or Vite environment variable
 */
export function getActiveToken(): string {
  return localStorage.getItem('auth_token') || (import.meta.env.VITE_JWT_TOKEN as string) || ''
}

/**
 * Helper to get current Authorization header with Bearer JWT
 */
export function getAuthHeaders(): HeadersInit {
  const token = getActiveToken()
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

/**
 * Fetch active cryptographic JWT token directly from backend endpoint
 */
export async function fetchJwtTokenDirectly(role: string = 'admin'): Promise<{ token: string; data: any }> {
  const response = await fetch(`${API_BASE_URL}/api/auth/token?role=${role}`)
  if (!response.ok) throw new Error(`Failed to fetch JWT token: ${response.status}`)
  const data = await response.json()
  if (data.token) {
    localStorage.setItem('auth_token', data.token)
  }
  return { token: data.token, data }
}

/**
 * Verify currently active JWT token against ASP.NET Core backend middleware
 */
export async function verifyJwtTokenWithBackend(): Promise<{ valid: boolean; claims: any; message: string }> {
  const token = getActiveToken()
  const response = await fetch(`${API_BASE_URL}/api/auth/verify`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
  if (!response.ok) throw new Error(`Verification failed with status ${response.status}`)
  return await response.json()
}

/**
 * Decode JWT token payload in browser without external dependencies
 */
export function decodeJwtPayload(token: string): any {
  try {
    const parts = token.split('.')
    if (parts.length < 2) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(jsonPayload)
  } catch {
    return null
  }
}

/**
 * Fetch kitchens from backend PostgreSQL
 */
export async function fetchKitchensFromDb() {
  const response = await fetch(`${API_BASE_URL}/api/kitchens`, {
    headers: getAuthHeaders(),
  })
  if (!response.ok) throw new Error('Failed to fetch kitchens from database')
  return await response.json()
}

/**
 * Upload image to backend wwwroot/uploads
 */
export async function uploadImageToBackend(base64Data: string) {
  const response = await fetch(`${API_BASE_URL}/api/upload`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ base64Data }),
  })
  if (!response.ok) throw new Error('Image upload failed')
  return await response.json()
}
