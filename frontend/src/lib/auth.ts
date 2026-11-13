import { writable } from 'svelte/store'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = (import.meta as any).env.PUBLIC_SUPABASE_URL
const supabaseAnonKey = (import.meta as any).env.PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing Supabase environment variables')
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

type UserRole = 'REGISTRANT' | 'PLAYER' | 'TOURNAMENT_DIRECTOR' | 'POD_CAPTAIN'

export interface AuthUser {
  id: string
  email: string
  firstName: string | null
  lastName: string | null
  roles: UserRole[]
}

export interface RestoredSession {
  authenticated: boolean
  user: AuthUser | null
  email: string | null
  warning: string | null
}

const API_BASE = 'http://localhost:4000'
const SESSION_CHECK_MS = 5000
const SIGN_IN_UNREACHABLE =
  'Could not reach the sign-in service. You can still register or sign in.'

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(SIGN_IN_UNREACHABLE)), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(error)
      }
    )
  })
}

function isUnreachable(error: { message?: string } | null): boolean {
  if (!error?.message) return false
  return /fetch|network|timeout|load failed|sign-in service/i.test(error.message)
}

export const authUser = writable<AuthUser | null>(null)
export const isAuthenticated = writable(false)
export const authToken = writable<string | null>(null)

function clearStores() {
  authUser.set(null)
  isAuthenticated.set(false)
  authToken.set(null)
}

export function applyAuth(token: string, user: AuthUser) {
  authToken.set(token)
  authUser.set(user)
  isAuthenticated.set(true)
}

// Read the Supabase session (persisted across refresh) and mirror it into the stores.
// Pages should call this on load instead of reading getSession themselves.
export async function restoreSession(): Promise<RestoredSession> {
  let data: Awaited<ReturnType<typeof supabase.auth.getSession>>['data']
  let error: Awaited<ReturnType<typeof supabase.auth.getSession>>['error']
  try {
    const result = await withTimeout(supabase.auth.getSession(), SESSION_CHECK_MS)
    data = result.data
    error = result.error
  } catch {
    // getSession waits on token refresh, which retries a dead network for ~30s.
    clearStores()
    return { authenticated: false, user: null, email: null, warning: SIGN_IN_UNREACHABLE }
  }

  if (error || !data.session) {
    clearStores()
    return {
      authenticated: false,
      user: null,
      email: null,
      warning: isUnreachable(error) ? SIGN_IN_UNREACHABLE : null
    }
  }

  const token = data.session.access_token
  const email = data.session.user.email ?? null
  authToken.set(token)
  isAuthenticated.set(true)

  try {
    const response = await withTimeout(
      fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      }),
      SESSION_CHECK_MS
    )

    if (!response.ok) {
      authUser.set(null)
      return { authenticated: true, user: null, email, warning: null }
    }

    const user = (await response.json()) as AuthUser
    applyAuth(token, user)
    return { authenticated: true, user, email: user.email || email, warning: null }
  } catch {
    authUser.set(null)
    return { authenticated: true, user: null, email, warning: null }
  }
}

export async function logout() {
  clearStores()
  await supabase.auth.signOut()
}
