import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Allowed email domain
const ALLOWED_DOMAIN = process.env.ALLOWED_EMAIL_DOMAIN || "monks.com";

// Development logging helper
// SECURITY: Console logs are disabled in production to prevent information leakage
const isDev = process.env.NODE_ENV === 'development';
const log = (...args: unknown[]) => {
    if (isDev) {
        console.log('🔐 [MIDDLEWARE]', ...args);
    }
};

export async function middleware(request: NextRequest) {
    const pathname = request.nextUrl.pathname;
    log(`Request to: ${pathname}`);

    // Create a response object that we'll use to set cookies
    let supabaseResponse = NextResponse.next({
        request,
    });

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet) {
                    // Set cookies on the request for incoming requests
                    cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));

                    // Update the supabaseResponse to include the new cookies
                    supabaseResponse = NextResponse.next({
                        request,
                    });

                    // Set cookies on the response for outgoing responses
                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, options)
                    );
                },
            },
        }
    );

    // Public paths that don't require authentication
    const isPublicPath =
        pathname.startsWith("/login") ||
        pathname.startsWith("/auth") ||
        pathname.startsWith("/api/test") || // Allow test routes in development
        pathname.startsWith("/_next") ||
        pathname.startsWith("/static") ||
        pathname.match(/\.(svg|png|jpg|jpeg|gif|webp|ico)$/);

    // Skip auth check for public paths
    if (isPublicPath) {
        log(`✓ Public path, skipping auth check`);
        return supabaseResponse;
    }

    // IMPORTANT: Use getUser() instead of getSession() to ensure server-side validation
    // This prevents token tampering and ensures a fresh check with the auth server
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (user) {
        log(`✅ User authenticated: ${user.email} (ID: ${user.id})`);

        // SECURITY: Validate email domain
        const allowedDomains = ["monks.com", "mediamonks.com", "jam3.com", "mightyhive.com"];
        const userEmail = user.email?.toLowerCase() || "";
        const hasValidDomain = allowedDomains.some(domain => userEmail.endsWith(`@${domain}`));

        if (!hasValidDomain) {
            log(`🚫 Invalid email domain: ${user.email}`);

            // Sign out user with invalid domain
            await supabase.auth.signOut();

            // Redirect to login with error
            const redirectUrl = new URL("/login", request.url);
            redirectUrl.searchParams.set("error", "invalid_domain");
            redirectUrl.searchParams.set("message", `Only company emails (@monks.com, @mediamonks.com, etc.) are allowed`);
            return NextResponse.redirect(redirectUrl);
        }

        // Check if user is trying to access login page while authenticated
        if (pathname === "/login") {
            log(`↩️ Redirecting authenticated user to home`);
            const redirectUrl = new URL("/", request.url);
            const redirectResponse = NextResponse.redirect(redirectUrl);

            // Transfer cookies to the redirect response
            const cookiesToTransfer = supabaseResponse.cookies.getAll();
            cookiesToTransfer.forEach((cookie) => {
                redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
            });

            return redirectResponse;
        }

        log(`✓ Request authorized, proceeding to ${pathname}`);
        return supabaseResponse;
    }

    // No user session found - redirect to login
    log(`🚫 No session found, redirecting to login`);
    const redirectUrl = new URL("/login", request.url);
    return NextResponse.redirect(redirectUrl);
}

export const config = {
    matcher: [
        /*
         * Match all request paths except:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - public files (images, etc.)
         */
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
};
