import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { createClient } from "@/lib/supabase-server";

const handler = NextAuth({
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        }),
    ],
    callbacks: {
        async signIn({ user, account, profile }) {
            if (!user.email) return false;

            // Check if email is from allowed domain
            const allowedDomain = process.env.ALLOWED_EMAIL_DOMAIN || "monks.com";
            if (!user.email.endsWith(`@${allowedDomain}`)) {
                return false;
            }

            try {
                const supabase = createClient();

                // Check if user profile exists
                const { data: existingProfile } = await supabase
                    .from("user_profiles")
                    .select("id")
                    .eq("email", user.email)
                    .single();

                if (!existingProfile) {
                    // Create new user profile
                    const { error: insertError } = await supabase
                        .from("user_profiles")
                        .insert({
                            id: user.id,
                            email: user.email,
                            name: user.name || user.email.split("@")[0],
                            image: user.image,
                            role: user.email === "yoann.leny@monks.com" ? "admin" : "team_member",
                        });

                    if (insertError) {
                        console.error("Error creating user profile:", insertError);
                        return false;
                    }
                }

                return true;
            } catch (error) {
                console.error("Sign in error:", error);
                return false;
            }
        },

        async session({ session, token }) {
            if (token) {
                session.user.id = token.id as string;
                session.user.role = token.role as string;
            }
            return session;
        },

        async jwt({ token, user, account }) {
            if (user) {
                token.id = user.id;

                // Fetch user role from database
                try {
                    const supabase = createClient();
                    const { data: profile } = await supabase
                        .from("user_profiles")
                        .select("role")
                        .eq("id", user.id)
                        .single();

                    token.role = profile?.role || "team_member";
                } catch (error) {
                    console.error("Error fetching user role:", error);
                    token.role = "team_member";
                }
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
});

export { handler as GET, handler as POST };