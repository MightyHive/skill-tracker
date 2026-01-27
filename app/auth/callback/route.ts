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
                console.log(`[Auth Callback] ID Mismatch detected. User: ${authUserId}, Profile: ${existingProfile.id}. Initiating migration.`);

                // Use SERVICE ROLE client for migration to bypass RLS
                const { createClient } = await import('@supabase/supabase-js');
                const adminClient = createClient(
                    process.env.NEXT_PUBLIC_SUPABASE_URL!,
                    process.env.SUPABASE_SERVICE_ROLE_KEY!,
                    { auth: { autoRefreshToken: false, persistSession: false } }
                );

                // 1. Fetch full existing data
                const { data: fullProfile } = await adminClient
                    .from("user_profiles")
                    .select("*")
                    .eq("id", existingProfile.id)
                    .single();

                if (fullProfile) {
                    try {
                        // 2. Rename old profile email to free up the unique constraint
                        const tempEmail = `migrated_${Date.now()}_${fullProfile.email}`;
                        const { error: renameError } = await adminClient
                            .from("user_profiles")
                            .update({ email: tempEmail })
                            .eq("id", existingProfile.id);

                        if (renameError) {
                            console.error("[Auth Callback] Failed to rename old profile:", renameError);
                            throw renameError;
                        }

                        // 3. Check if a profile was already created for the new ID (by trigger) and remove it
                        const { data: triggerProfile } = await adminClient
                            .from("user_profiles")
                            .select("id")
                            .eq("id", authUserId)
                            .single();

                        if (triggerProfile) {
                            await adminClient.from("user_profiles").delete().eq("id", authUserId);
                            console.log("[Auth Callback] Deleted trigger-created profile to make way for migration.");
                        }

                        // 4. Create new profile with correct Auth ID and original data
                        const { id, created_at, updated_at, ...profileData } = fullProfile;
                        const newProfile = {
                            ...profileData,
                            id: authUserId, // The critical switch
                            email: userEmail, // Ensure correct email
                            last_login_at: new Date().toISOString(),
                            updated_at: new Date().toISOString()
                        };

                        const { error: insertError } = await adminClient
                            .from("user_profiles")
                            .insert(newProfile);

                        if (insertError) {
                            console.error("[Auth Callback] Failed to insert migrated profile:", insertError);
                            throw insertError;
                        }

                        // 5. Migrate related data (Skills, Certs, etc.)
                        console.log("[Auth Callback] Migrating related entities...");

                        // Skills
                        await adminClient
                            .from("user_skills")
                            .update({ user_id: authUserId })
                            .eq("user_id", existingProfile.id);

                        // Certifications
                        await adminClient
                            .from("user_certifications")
                            .update({ user_id: authUserId })
                            .eq("user_id", existingProfile.id);

                        // Manager References (update people who report to this user)
                        await adminClient
                            .from("user_profiles")
                            .update({ manager_id: authUserId })
                            .eq("manager_id", existingProfile.id);

                        // 6. Delete old profile
                        await adminClient
                            .from("user_profiles")
                            .delete()
                            .eq("id", existingProfile.id);

                        console.log("[Auth Callback] Migration successfully completed.");

                        // Log audit event
                        await adminClient.from("audit_events").insert({
                            event_type: "profile_migration_success",
                            user_id: authUserId,
                            ip_address: ipAddress,
                            metadata: {
                                original_id: existingProfile.id,
                                email: userEmail
                            }
                        });

                        // Enrich profile from BigQuery if needed
                        try {
                            await adminClient.rpc("enrich_profile_on_login", {
                                p_user_id: authUserId,
                                p_email: userEmail
                            });
                            console.log("[Auth Callback] Profile enrichment completed after migration.");
                        } catch (enrichError) {
                            console.error("[Auth Callback] Enrichment failed after migration:", enrichError);
                            // Continue - don't block login if enrichment fails
                        }


                    } catch (migrationError) {
                        console.error("[Auth Callback] Critical Migration Error:", migrationError);
                        // Attempt to rollback email rename if possible? 
                        // For now, logging is key. The user might end up with a temp email profile if insert fails.
                    }
                }
            } else {
                // Profile matches, update login time
                await supabase
                    .from("user_profiles")
                    .update({ last_login_at: new Date().toISOString() })
                    .eq("id", authUserId);

                // Enrich profile from BigQuery if needed
                try {
                    await supabase.rpc("enrich_profile_on_login", {
                        p_user_id: authUserId,
                        p_email: userEmail
                    });
                    console.log("[Auth Callback] Profile enrichment completed for existing user.");
                } catch (enrichError) {
                    console.error("[Auth Callback] Enrichment failed:", enrichError);
                    // Continue - don't block login if enrichment fails
                }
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

            // Enrich profile from BigQuery if needed
            try {
                await supabase.rpc("enrich_profile_on_login", {
                    p_user_id: authUserId,
                    p_email: userEmail
                });
                console.log("[Auth Callback] Profile enrichment completed for new user.");
            } catch (enrichError) {
                console.error("[Auth Callback] Enrichment failed for new user:", enrichError);
                // Continue - don't block login if enrichment fails
            }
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
