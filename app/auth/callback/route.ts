import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { logger } from "@/lib/utils";

export async function GET(request: NextRequest) {
    const requestUrl = new URL(request.url);
    const code = requestUrl.searchParams.get("code");
    const next = requestUrl.searchParams.get("next") || "/";
    const errorParam = requestUrl.searchParams.get("error");
    const errorDescription = requestUrl.searchParams.get("error_description");

    // Use the origin from the request headers to avoid localhost issues in production
    const origin = request.headers.get("origin") || requestUrl.origin;

    logger.info("Auth callback initiated", {
        hasCode: !!code,
        hasError: !!errorParam,
        origin
    });

    if (errorParam) {
        logger.error("Auth callback error from provider", {
            error: errorParam,
            description: errorDescription
        });
    }

    if (!code) {
        logger.error("Auth callback missing authorization code");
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
                        } catch (error) {
                            // Ignored in middleware context
                            logger.warn("Failed to set auth cookies", { error });
                        }
                    },
                },
            }
        );

        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
            // Force an absolute redirect to prevent localhost issues
            const redirectUrl = `${origin}${next}`;
            logger.info("Auth callback successful, redirecting", { redirectUrl });
            return NextResponse.redirect(redirectUrl);
        } else {
            logger.error("Failed to exchange code for session", {
                error: error.message,
                code: error.name,
            });
        }
    }

    // Return the user to an error page with instructions
    const errorUrl = `${origin}/login?error=auth`;
    logger.warn("Auth callback failed, redirecting to login", { errorUrl });
    return NextResponse.redirect(errorUrl);
}
