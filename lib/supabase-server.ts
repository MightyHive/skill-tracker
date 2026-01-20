import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Server Component Client (uses anon key, subject to RLS)
// This is the PRIMARY client for authenticated operations
export async function createClient() {
    const cookieStore = await cookies();
    return createServerClient(supabaseUrl, supabaseAnonKey, {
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
    });
}

/**
 * Get the current user session with profile data
 * This is the main function to get authenticated user info
 * 
 * Returns null if not authenticated
 * Returns { user, isImpersonating, actualAdminId } if authenticated
 */
export async function getUserSession() {
    const supabase = await createClient();
    const cookieStore = await cookies();

    try {
        // Get authenticated user from Supabase Auth
        const { data: { user }, error } = await supabase.auth.getUser();

        if (error || !user) {
            return null;
        }

        // Check for impersonation session (secure, DB-based)
        const impersonationToken = cookieStore.get("impersonation_token")?.value;

        if (impersonationToken) {
            // Verify impersonation session from database
            const { data: impersonation } = await supabase
                .from("admin_impersonation_sessions")
                .select("*")
                .eq("session_token", impersonationToken)
                .eq("is_active", true)
                .single();

            if (impersonation && impersonation.admin_id === user.id) {
                // Valid impersonation: return target user's data
                const { data: targetProfile } = await supabase
                    .from("user_profiles")
                    .select("*")
                    .eq("id", impersonation.target_user_id)
                    .single();

                if (targetProfile) {
                    return {
                        user: {
                            id: targetProfile.id,
                            email: targetProfile.email,
                            name: targetProfile.name,
                            image: targetProfile.image,
                            role: targetProfile.role
                        },
                        isImpersonating: true,
                        actualAdminId: user.id,
                        isAdminImpersonating: true
                    };
                }
            }
        }

        // Normal flow: Fetch role from profile using RLS-protected query
        // The new RLS policies work correctly, no need for service client!
        const { data: profile, error: profileError } = await supabase
            .from("user_profiles")
            .select("*")
            .eq("id", user.id)
            .single();

        // Profile should always exist (created by trigger), but handle edge case
        if (profileError || !profile) {
            // This should rarely happen with the new trigger system
            // But if it does, return minimal user info
            return {
                user: {
                    id: user.id,
                    email: user.email || "",
                    name: user.user_metadata?.name || user.email?.split("@")[0] || "User",
                    image: user.user_metadata?.avatar_url || user.user_metadata?.picture,
                    role: "team_member"
                },
                isImpersonating: false
            };
        }

        // Update last login time (async, don't wait)
        supabase
            .from("user_profiles")
            .update({ last_login_at: new Date().toISOString() })
            .eq("id", user.id)
            .then(() => {
                // Log to audit events
                return supabase.from("audit_events").insert({
                    event_type: "login",
                    user_id: user.id,
                    metadata: {
                        email: user.email,
                        timestamp: new Date().toISOString()
                    }
                });
            });

        return {
            user: {
                id: profile.id,
                email: profile.email,
                name: profile.name,
                image: profile.image,
                role: profile.role
            },
            isImpersonating: false
        };
    } catch (error) {
        console.error("[getUserSession] Error:", error);
        return null;
    }
}

/**
 * Get the actual admin's session when impersonating
 * Used for audit logging and displaying "You are impersonating..." banner
 */
export async function getActualAdminSession() {
    const supabase = await createClient();
    const cookieStore = await cookies();

    const impersonationToken = cookieStore.get("impersonation_token")?.value;
    if (!impersonationToken) return null;

    try {
        const { data: impersonation } = await supabase
            .from("admin_impersonation_sessions")
            .select("admin_id")
            .eq("session_token", impersonationToken)
            .eq("is_active", true)
            .single();

        if (!impersonation) return null;

        const { data: adminProfile } = await supabase
            .from("user_profiles")
            .select("*")
            .eq("id", impersonation.admin_id)
            .single();

        if (adminProfile) {
            return {
                id: adminProfile.id,
                email: adminProfile.email,
                name: adminProfile.name,
                image: adminProfile.image,
                role: adminProfile.role
            };
        }
    } catch (error) {
        console.error("[getActualAdminSession] Error:", error);
    }

    return null;
}

/**
 * Audit logging helper
 * Logs security-relevant events to audit_events table
 */
export async function logAuditEvent(params: {
    eventType: string;
    userId?: string;
    actorId?: string;
    metadata?: Record<string, unknown>;
    ipAddress?: string;
    userAgent?: string;
}) {
    const supabase = await createClient();

    try {
        await supabase.from("audit_events").insert({
            event_type: params.eventType,
            user_id: params.userId || null,
            actor_id: params.actorId || null,
            metadata: params.metadata || {},
            ip_address: params.ipAddress || null,
            user_agent: params.userAgent || null
        });
    } catch (error) {
        console.error("[logAuditEvent] Error:", error);
        // Don't throw - audit logging failures shouldn't break the app
    }
}
