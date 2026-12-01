import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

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

function isAdminRoute(pathname: string) {
  return pathname === '/admin' || pathname.startsWith('/admin/')
}

export async function updateSession(request: NextRequest) {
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

  const { pathname } = request.nextUrl
  const adminRoute = isAdminRoute(pathname)

  // getUser() costs a network round-trip: only pay it on admin routes.
  // Public pages still get the cookie-based session refresh above.
  let user: { app_metadata?: Record<string, unknown> } | null = null
  if (adminRoute) {
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser()
    user = authUser
  }

  if (adminRoute && pathname !== '/admin/login') {
    const role = user?.app_metadata?.role as string | undefined
    const authorized =
      Boolean(user) && typeof role === 'string' && STAFF_ROLES.includes(role)

    if (!authorized) {
      const url = request.nextUrl.clone()
      url.pathname = '/admin/login'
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
