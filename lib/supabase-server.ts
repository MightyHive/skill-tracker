import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Server Component Client (uses anon key, subject to RLS)
export async function createClient() {
    const cookieStore = cookies();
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
                    // Ignored
                }
            },
        },
    });
}

// Service Role Client (bypasses RLS, for internal operations)
export function createServiceClient() {
    return createSupabaseClient(supabaseUrl, supabaseServiceKey, {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    });
}

export async function getUserSession() {
    const supabase = await createClient();
    const serviceSupabase = createServiceClient(); // Use service role for profile queries
    const cookieStore = await cookies();

    try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error || !user) return null;

        // Check if admin is impersonating another user
        const impersonatedUserId = cookieStore.get("impersonated_user_id")?.value;
        const actualAdminId = cookieStore.get("actual_admin_id")?.value;

        // If impersonating, return the impersonated user's data
        if (impersonatedUserId && actualAdminId && user.id === actualAdminId) {
            const { data: impersonatedProfile } = await serviceSupabase
                .from("user_profiles")
                .select("*")
                .eq("id", impersonatedUserId)
                .single();

            if (impersonatedProfile) {
                return {
                    user: {
                        id: impersonatedProfile.id,
                        email: impersonatedProfile.email,
                        name: impersonatedProfile.name,
                        image: impersonatedProfile.image,
                        role: impersonatedProfile.role
                    },
                    isImpersonating: true,
                    actualAdminId: actualAdminId,
                    isAdminImpersonating: true // New flag to easily check if it's an admin acting
                };
            }
        }

        // Normal flow: Fetch role from profile using service client (bypasses RLS)
        const { data: profile, error: profileError } = await serviceSupabase
            .from("user_profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        // If profile doesn't exist, create it
        if (profileError || !profile) {
            const { data: newProfile } = await serviceSupabase
                .from("user_profiles")
                .insert({
                    id: user.id,
                    email: user.email!,
                    name: user.user_metadata?.name || user.email?.split("@")[0] || "User",
                    image: user.user_metadata?.avatar_url || user.user_metadata?.picture,
                    role: "team_member"
                })
                .select("role")
                .single();

            return {
                user: {
                    id: user.id,
                    email: user.email!,
                    name: user.user_metadata?.name || user.email?.split("@")[0] || "User",
                    image: user.user_metadata?.avatar_url || user.user_metadata?.picture,
                    role: newProfile?.role || "team_member"
                },
                isImpersonating: false
            };
        }

        return {
            user: {
                id: user.id,
                email: user.email!,
                name: user.user_metadata?.name || user.email?.split("@")[0] || "User",
                image: user.user_metadata?.avatar_url || user.user_metadata?.picture,
                role: profile.role || "team_member"
            },
            isImpersonating: false
        };
    } catch (error) {
        return null;
    }
}

// Get the actual admin's session (used for audit logging when impersonating)
export async function getActualAdminSession() {
    const supabase = await createClient();
    const cookieStore = await cookies();
    const actualAdminId = cookieStore.get("actual_admin_id")?.value;

    if (!actualAdminId) return null;

    try {
        const { data: profile } = await supabase
            .from("user_profiles")
            .select("*")
            .eq("id", actualAdminId)
            .single();

        if (profile) {
            return {
                id: profile.id,
                email: profile.email,
                name: profile.name,
                image: profile.image,
                role: profile.role
            };
        }
    } catch (error) {
        return null;
    }

    return null;
}
