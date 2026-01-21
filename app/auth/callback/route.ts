import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

// Allowed email domains
const ALLOWED_DOMAINS = ["monks.com", "mediamonks.com", "jam3.com", "mightyhive.com"];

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
    const userEmail = data.user?.email?.toLowerCase() || "";
    const hasValidDomain = ALLOWED_DOMAINS.some(domain => userEmail.endsWith(`@${domain}`));

    if (data.user && !hasValidDomain) {
        // Sign out the user immediately
        await supabase.auth.signOut();

        const errorUrl = `${origin}/login?error=invalid_domain&message=${encodeURIComponent(
            `Only company email addresses (@monks.com, @mediamonks.com, etc.) are allowed`
        )}`;
        return NextResponse.redirect(errorUrl);
    }

    // Get client IP and user agent for audit logging
    const ipAddress = request.headers.get("x-forwarded-for")?.split(",")[0] ||
        request.headers.get("x-real-ip") ||
        "unknown";
    const userAgent = request.headers.get("user-agent") || "unknown";

    // Ensure user profile exists and is linked correctly
    if (data.user?.email) {
        const authUserId = data.user.id;
        const userEmail = data.user.email;
        const userName = data.user.user_metadata?.name || userEmail.split("@")[0];
        const userImage = data.user.user_metadata?.avatar_url || data.user.user_metadata?.picture;

        // 1. Check for existing profile by email (pre-seeded or already created)
        const { data: existingProfile } = await supabase
            .from("user_profiles")
            .select("id, email, role")
            .eq("email", userEmail)
            .single();

        if (existingProfile) {
            if (existingProfile.id !== authUserId) {
                // Profile found by email but has wrong ID (likely pre-seeded with deterministic UUID)
                // We need to delete the old profile and create a new one with the correct auth user ID
                // First, get all the profile data
                const { data: fullProfile } = await supabase
                    .from("user_profiles")
                    .select("*")
                    .eq("email", userEmail)
                    .single();

                if (fullProfile) {
                    // Delete the old profile (this will cascade to user_skills, user_certifications, etc.)
                    await supabase
                        .from("user_profiles")
                        .delete()
                        .eq("email", userEmail);

                    // Create new profile with correct auth user ID, preserving all seeded data
                    const { error: insertError } = await supabase
                        .from("user_profiles")
                        .insert({
                            id: authUserId,
                            email: fullProfile.email,
                            name: fullProfile.name || userName,
                            image: userImage || fullProfile.image,
                            role: fullProfile.role || "team_member",
                            title: fullProfile.title,
                            team: fullProfile.team,
                            department: fullProfile.department,
                            country: fullProfile.country,
                            region: fullProfile.region,
                            employee_id: fullProfile.employee_id,
                            manager_id: fullProfile.manager_id,
                            profile_completeness: fullProfile.profile_completeness || 0,
                            last_login_at: new Date().toISOString(),
                            created_at: fullProfile.created_at,
                            updated_at: new Date().toISOString()
                        });

                    if (insertError) {
                        console.error("Failed to recreate profile with correct ID:", insertError);
                        // Log to audit events
                        await supabase.from("audit_events").insert({
                            event_type: "profile_link_failed",
                            user_id: authUserId,
                            ip_address: ipAddress,
                            user_agent: userAgent,
                            metadata: { email: userEmail, error: insertError.message }
                        });
                    } else {
                        // Update any users who had this person as their manager
                        await supabase
                            .from("user_profiles")
                            .update({ manager_id: authUserId })
                            .eq("manager_id", existingProfile.id);
                    }
                }
            } else {
                // Profile already correctly linked, just update last login
                await supabase
                    .from("user_profiles")
                    .update({ last_login_at: new Date().toISOString() })
                    .eq("id", authUserId);
            }
        } else {
            // 2. No profile found by email, create a new one
            // This is a safety net if the DB trigger hasn't fired or failed
            await supabase
                .from("user_profiles")
                .insert({
                    id: authUserId,
                    email: userEmail,
                    name: userName,
                    image: userImage,
                    role: "team_member",
                    last_login_at: new Date().toISOString()
                });
        }

        // Log successful login
        try {
            await supabase.from("audit_events").insert({
                event_type: "login_success",
                user_id: authUserId,
                ip_address: ipAddress,
                user_agent: userAgent,
                metadata: {
                    email: userEmail,
                    provider: data.user.app_metadata?.provider || "unknown",
                    timestamp: new Date().toISOString(),
                },
            });
        } catch {
            // Ignore audit logging errors
        }
    }

    // Successful authentication - redirect to app
    const redirectUrl = `${origin}${next}`;

    return NextResponse.redirect(redirectUrl);
}
