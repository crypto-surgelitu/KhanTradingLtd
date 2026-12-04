import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { checkRateLimit, getClientIp } from '@/server/security/rate-limit'
import {
  GATE_COOKIE,
  LOGIN_GLOBAL_RATE_LIMIT,
  LOGIN_RATE_LIMIT,
  staffLoginPath,
  verifyGateToken,
} from '@/server/security/staff-gate'

// Staff role allow-list for the middleware gate. 'ADMIN' is the seed value;
// the owner/manager/accounts/sales vocabulary (DESIGN.md Section 7.4) is
// accepted too until the owner rules on a single vocabulary.
const STAFF_ROLES: readonly string[] = [
  'ADMIN',
  'owner',
  'manager',
  'accounts',
  'sales',
]

function isStaffRoute(pathname: string) {
  return pathname === '/staff' || pathname.startsWith('/staff/')
}

// Normalise before comparing so trailing slashes, `trailingSlash: true` or
// future rewrites cannot step around the login-path checks.
function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, '')
  return trimmed.length === 0 ? '/' : trimmed
}

// The middleware computes the client IP once per request to the staff login
// path and stamps it into this request header (overwriting any client-supplied
// value). The gate page reads it back so the IP-bound token verification
// always uses exactly the same IP as the middleware.
const STAFF_CLIENT_IP_HEADER = 'x-staff-client-ip'

export async function updateSession(request: NextRequest) {
  const pathname = normalizePath(request.nextUrl.pathname)
  const loginPath = staffLoginPath()

  // The old login URL has been decommissioned: it must vanish with a 404,
  // never redirect to the new location (Phase 3d).
  if (pathname === '/admin/login') {
    return new NextResponse('Not Found', { status: 404 })
  }

  let clientIpValue = 'unknown'
  if (pathname === loginPath) {
    clientIpValue = getClientIp(request)
    request.headers.set(STAFF_CLIENT_IP_HEADER, clientIpValue)
  }

  // Phase 3d: the login action is only reachable behind the PIN gate.
  // POSTs to the hidden login path must carry a valid (HMAC-signed,
  // IP-bound) gate cookie — otherwise 403 before the action runs — and are
  // then rate limited (per-IP 5/10min and a global backstop) for the
  // credentialed phase.
  if (request.method === 'POST' && pathname === loginPath) {
    const gateValid = await verifyGateToken(
      request.cookies.get(GATE_COOKIE)?.value,
      clientIpValue,
    )
    if (!gateValid) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'GATE_REQUIRED',
            message: 'Staff access PIN required before signing in.',
          },
        },
        { status: 403 },
      )
    }

    const perIp = checkRateLimit(
      `admin-login:${clientIpValue}`,
      LOGIN_RATE_LIMIT,
    )
    if (!perIp.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'RATE_LIMITED',
            message:
              'Too many sign-in attempts. Please try again in a few minutes.',
          },
        },
        {
          status: 429,
          headers: { 'Retry-After': String(perIp.retryAfterSeconds) },
        },
      )
    }

    const global = checkRateLimit('admin-login:global', LOGIN_GLOBAL_RATE_LIMIT)
    if (!global.allowed) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'RATE_LIMITED',
            message:
              'Too many sign-in attempts. Please try again in a few minutes.',
          },
        },
        {
          status: 429,
          headers: { 'Retry-After': String(global.retryAfterSeconds) },
        },
      )
    }
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      },
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({
            request: {
              headers: request.headers,
            },
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const staffRoute = isStaffRoute(pathname) && pathname !== loginPath

  // getUser() costs a network round-trip: only pay it on staff routes.
  // Public pages still get the cookie-based session refresh above.
  let user: { app_metadata?: Record<string, unknown> } | null = null
  if (staffRoute) {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser()
    user = authUser
  }

  if (staffRoute) {
    const role = user?.app_metadata?.role as string | undefined
    const authorized =
      Boolean(user) && typeof role === 'string' && STAFF_ROLES.includes(role)

    if (!authorized) {
      const url = request.nextUrl.clone()
      url.pathname = loginPath
      url.search = ''
      const redirectResponse = NextResponse.redirect(url)
      // Carry any cookies written during the refresh onto the redirect
      // response so stale session cookies cannot survive.
      for (const cookie of response.cookies.getAll()) {
        redirectResponse.cookies.set(cookie)
      }
      return redirectResponse
    }
  }

  return response
}
