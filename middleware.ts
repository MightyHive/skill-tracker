import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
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
                    cookiesToSet.forEach(({ name, value, options }) => {
                        request.cookies.set(name, value);
                    });
                    response = NextResponse.next({
                        request: {
                            headers: request.headers,
                        },
                    });
                    cookiesToSet.forEach(({ name, value, options }) => {
                        response.cookies.set(name, value, options);
                    });
                },
            },
        }
    );

    // Refreshing the session cookie is required for the Server Components
    // to function correctly.
    const { data: { user }, error } = await supabase.auth.getUser();

    // Loop prevention: If user is not logged in and not on a public path, redirect to login
    if (!user && !request.nextUrl.pathname.startsWith("/login") && !request.nextUrl.pathname.startsWith("/auth")) {
        // Exclude public assets
        if (!request.nextUrl.pathname.startsWith("/_next") && !request.nextUrl.pathname.startsWith("/static")) {
            return NextResponse.redirect(new URL("/login", request.url));
        }
    }

    // If user is logged in and on login page, redirect to home
    if (user && request.nextUrl.pathname.startsWith("/login")) {
        const url = request.nextUrl.clone()
        url.pathname = '/'
        const newResponse = NextResponse.redirect(url)

        // Copy cookies from Supabase response (which were set in setAll calls)
        response.cookies.getAll().forEach((cookie) => {
            newResponse.cookies.set(cookie.name, cookie.value, cookie)
        })

        return newResponse
    }

    return response;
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
