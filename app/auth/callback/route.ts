import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
    const requestUrl = new URL(request.url);
    const code = requestUrl.searchParams.get("code");
    const next = requestUrl.searchParams.get("next") || "/";
    const errorParam = requestUrl.searchParams.get("error");
    const errorDescription = requestUrl.searchParams.get("error_description");

    // Use the origin from the request headers to avoid localhost issues in production
    const origin = request.headers.get("origin") || requestUrl.origin;

    console.log("Auth Callback Hit:", request.url);
    if (errorParam) {
        console.error("Auth Callback Error Param:", errorParam, errorDescription);
    }
    if (!code) {
        console.error("Auth Callback: No code provided");
    }

    if (code) {
        const cookieStore = await cookies(); // Await for Next.js 15 compatibility
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll();
                    },
                    setAll(cookiesToSet) {
                        try {
                            cookiesToSet.forEach(({ name, value, options }) => {
                                cookieStore.set(name, value, options);
                            });
                        } catch {
                            // Ignored in middleware context
                        }
                    },
                },
            }
        );

        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
            // Force an absolute redirect to prevent localhost issues
            const redirectUrl = `${origin}${next}`;
            console.log("Auth Callback Success, redirecting to:", redirectUrl);
            return NextResponse.redirect(redirectUrl);
        } else {
            console.error("Auth Callback Error:", error);
        }
    }

    // Return the user to an error page with instructions
    return NextResponse.redirect(`${origin}/login?error=auth`);
}
