import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

// Allowed email domain
const ALLOWED_DOMAIN = process.env.ALLOWED_EMAIL_DOMAIN || "monks.com";

export async function GET(request: NextRequest) {
    const requestUrl = new URL(request.url);
    const code = requestUrl.searchParams.get("code");
    const next = requestUrl.searchParams.get("next") || "/";
    const errorParam = requestUrl.searchParams.get("error");
    const errorDescription = requestUrl.searchParams.get("error_description");

    // Use the origin from the request headers
    const origin = request.headers.get("origin") || requestUrl.origin;

    // Log error from OAuth provider
    if (errorParam) {
        const errorUrl = `${origin}/login?error=auth&message=${encodeURIComponent(
            errorDescription || "Authentication failed"
        )}`;
        return NextResponse.redirect(errorUrl);
    }

    // Check for authorization code
    if (!code) {
        const errorUrl = `${origin}/login?error=auth&message=${encodeURIComponent(
            "Missing authorization code"
        )}`;
        return NextResponse.redirect(errorUrl);
    }

    // Exchange code for session
    const cookieStore = await cookies();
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
                        // Cookie setting failed - ignore
                    }
                },
            },
        }
    );

    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
        const errorUrl = `${origin}/login?error=auth&message=${encodeURIComponent(
            "Failed to authenticate. Please try again."
        )}`;
        return NextResponse.redirect(errorUrl);
    }

    // Validate email domain (secondary check, primary is in middleware)
    if (data.user && data.user.email && !data.user.email.endsWith(`@${ALLOWED_DOMAIN}`)) {
        // Sign out the user immediately
        await supabase.auth.signOut();

        const errorUrl = `${origin}/login?error=invalid_domain&message=${encodeURIComponent(
            `Only @${ALLOWED_DOMAIN} email addresses are allowed`
        )}`;
        return NextResponse.redirect(errorUrl);
    }

    // Get client IP and user agent for audit logging
    const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0] ||
        request.headers.get("x-real-ip") ||
        "unknown";
    const userAgent = request.headers.get("user-agent") || "unknown";

    // Log successful authentication to audit events
    if (data.user) {
        try {
            await supabase.from("audit_events").insert({
                event_type: "login_success",
                user_id: data.user.id,
                ip_address: ipAddress,
                user_agent: userAgent,
                metadata: {
                    email: data.user.email,
                    provider: data.user.app_metadata?.provider || "unknown",
                    timestamp: new Date().toISOString(),
                },
            });
        } catch {
            // Don't fail auth if audit logging fails
        }
    }

    // Successful authentication - redirect to app
    const redirectUrl = `${origin}${next}`;

    return NextResponse.redirect(redirectUrl);
}
