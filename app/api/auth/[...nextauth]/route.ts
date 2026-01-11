import NextAuth, { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export const authOptions: NextAuthOptions = {
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            authorization: {
                params: {
                    hd: process.env.ALLOWED_EMAIL_DOMAIN || "monks.com", // Domain restriction
                    prompt: "consent",
                    access_type: "offline",
                    response_type: "code",
                },
            },
        }),
    ],
    callbacks: {
        async signIn({ user, account, profile }) {
            // Verify email domain
            const allowedDomain = process.env.ALLOWED_EMAIL_DOMAIN || "monks.com";
            if (!user.email?.endsWith(`@${allowedDomain}`)) {
                console.log(`Rejected login from ${user.email} - not @${allowedDomain}`);
                return false;
            }

            try {
                // Check if user profile exists
                const { data: existingProfile, error } = await supabase
                    .from("user_profiles")
                    .select("*")
                    .eq("email", user.email)
                    .single();

                if (error && error.code !== "PGRST116") {
                    // PGRST116 = not found
                    console.error("Error checking user profile:", error);
                }

                if (!existingProfile) {
                    // Auto-assign role based on email
                    const role = user.email === "yoann.leny@monks.com" ? "admin" : "team_member";

                    // Create user profile
                    const { error: insertError } = await supabase
                        .from("user_profiles")
                        .insert({
                            id: user.id,
                            email: user.email,
                            name: user.name || user.email.split("@")[0],
                            role: role,
                            title: "",
                            team: "",
                            department: "",
                            profile_completeness: 20,
                            created_at: new Date().toISOString(),
                        });

                    if (insertError) {
                        console.error("Error creating user profile:", insertError);
                        return false;
                    }

                    console.log(`Created new ${role} profile for ${user.email}`);
                }

                return true;
            } catch (error) {
                console.error("Error in signIn callback:", error);
                return false;
            }
        },
        async session({ session, token }) {
            if (session.user) {
                // Add user ID and role to session
                session.user.id = token.sub!;

                // Fetch user role from database
                const { data: profile } = await supabase
                    .from("user_profiles")
                    .select("role")
                    .eq("email", session.user.email)
                    .single();

                session.user.role = profile?.role || "team_member";
            }
            return session;
        },
        async jwt({ token, user, account }) {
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
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
