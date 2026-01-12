import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Server Component Client
export function createClient() {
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

// Admin Client (Server-side only)
export function createAdminClient() {
    const cookieStore = cookies();
    return createServerClient(supabaseUrl, supabaseServiceRoleKey, {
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

export async function getUserSession() {
    const supabase = createClient();
    try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error || !user) return null;

        // Fetch role from profile
        const { data: profile } = await supabase
            .from("user_profiles")
            .select("role")
            .eq("id", user.id)
            .single();

        return {
            user: {
                id: user.id,
                email: user.email!,
                name: user.user_metadata?.name || user.email?.split("@")[0] || "User",
                image: user.user_metadata?.avatar_url || user.user_metadata?.picture,
                role: profile?.role || "team_member"
            }
        };
    } catch (error) {
        return null;
    }
}

