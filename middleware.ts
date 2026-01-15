import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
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

    // IMPORTANT: Use getUser() instead of getSession() to ensure server-side validation
    // This prevents token tampering and ensures a fresh check with the auth server
    const {
        data: { user },
    } = await supabase.auth.getUser();

    // Public paths that don't require authentication
    const isPublicPath =
        request.nextUrl.pathname.startsWith("/login") ||
        request.nextUrl.pathname.startsWith("/auth") ||
        request.nextUrl.pathname.startsWith("/_next") ||
        request.nextUrl.pathname.startsWith("/static") ||
        request.nextUrl.pathname.match(/\.(svg|png|jpg|jpeg|gif|webp|ico)$/);

    // Redirect to login if not authenticated and trying to access protected routes
    if (!user && !isPublicPath) {
        const redirectUrl = new URL("/login", request.url);
        return NextResponse.redirect(redirectUrl);
    }

    // Redirect to home if authenticated and trying to access login page
    if (user && request.nextUrl.pathname === "/login") {
        const redirectUrl = new URL("/", request.url);
        const redirectResponse = NextResponse.redirect(redirectUrl);

        // Ensure cookies are transferred to the redirect response
        supabaseResponse.cookies.getAll().forEach((cookie) => {
            redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
        });

        return redirectResponse;
    }

    // Return response with updated cookies
    return supabaseResponse;
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * Feel free to modify this pattern to include more paths.
         */
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
};
