import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { createAdminClient } from "./supabase-server";

// Validate environment variables
if (!process.env.NEXTAUTH_SECRET) {
    console.error("❌ Missing NEXTAUTH_SECRET environment variable.");
}
if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    console.error("❌ Missing Google OAuth credentials. Sign-in will fail.");
}

export const authOptions: NextAuthOptions = {
    secret: process.env.NEXTAUTH_SECRET,
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID || "",
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
            authorization: {
                params: {
                    hd: process.env.ALLOWED_EMAIL_DOMAIN || "monks.com", // Domain restriction
                    prompt: "consent",
                    access_type: "offline",
                    _response_type: "code",
                },
            },
        }),
    ],
    callbacks: {
        async signIn({ user }) {
            // 1. Verify email domain
            const allowedDomain = process.env.ALLOWED_EMAIL_DOMAIN || "monks.com";
            if (!user.email?.endsWith(`@${allowedDomain}`)) {
                console.log(`Rejected login from ${user.email} - not @${allowedDomain}`);
                return false;
            }

            try {
                // Instantiate Supabase client inside the callback
                const supabaseAdmin = createAdminClient();

                // 2. Auto-assign role based on email
                const role = user.email === "yoann.leny@monks.com" ? "admin" : "team_member";

                // 3. Upsert user profile (Create if New, Update if Changed)
                const { error: upsertError } = await supabaseAdmin
                    .from("user_profiles")
                    .upsert({
                        id: user.id,
                        email: user.email,
                        name: user.name || user.email.split("@")[0],
                        image: user.image, // Sync profile picture from Google
                        role: role,
                        updated_at: new Date().toISOString(),
                    }, {
                        onConflict: 'email',
                        ignoreDuplicates: false
                    });

                if (upsertError) {
                    console.error("❌ Profile sync failed (non-blocking):", upsertError);
                    // Return true to allow login even if profile sync fails
                    return true;
                }

                console.log(`✅ Profile synced for ${user.email} (Role: ${role})`);
                return true;
            } catch (error) {
                console.error("❌ Error in signIn callback (non-blocking):", error);
                // Return true to allow login even if there's an error
                return true;
            }
        },
        async session({ session, token }) {
            if (session.user) {
                // Add user ID and role to session
                session.user.id = token.sub!;

                // Fetch user role from database with hardcoded fallback for admin
                try {
                    const supabaseAdmin = createAdminClient();
                    const { data: profile } = await supabaseAdmin
                        .from("user_profiles")
                        .select("role")
                        .eq("email", session.user.email)
                        .single();

                    session.user.role = profile?.role || (session.user.email === "yoann.leny@monks.com" ? "admin" : "team_member");
                } catch (error) {
                    session.user.role = session.user.email === "yoann.leny@monks.com" ? "admin" : "team_member";
                }
            }
            return session;
        },
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id;
            }
            return token;
        },
    },
    pages: {
        signIn: "/login",
        error: "/login",
    },
    session: {
        strategy: "jwt",
    },
    debug: process.env.NODE_ENV === "development",
};
