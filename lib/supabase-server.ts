import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Server Component Client
export function createClient() {
    return createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
            getAll() {
                return cookies().getAll();
            },
            setAll(cookiesToSet) {
                try {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookies().set(name, value, options);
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
    return createServerClient(supabaseUrl, supabaseServiceRoleKey, {
        cookies: {
            getAll() {
                return cookies().getAll();
            },
            setAll(cookiesToSet) {
                try {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookies().set(name, value, options);
                    });
                } catch {
                    // Ignored
                }
            },
        },
    });
}
