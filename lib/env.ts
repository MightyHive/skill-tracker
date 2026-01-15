import { z } from "zod";

/**
 * Environment variable schema validation
 * This ensures all required environment variables are present and correctly typed at startup
 */
const envSchema = z.object({
    // Supabase
    NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

    // Google OAuth
    GOOGLE_CLIENT_ID: z.string().min(1),
    GOOGLE_CLIENT_SECRET: z.string().min(1),

    // Google Directory API (optional)
    GOOGLE_SERVICE_ACCOUNT_EMAIL: z.string().email().optional(),
    GOOGLE_PRIVATE_KEY: z.string().optional(),
    GOOGLE_ADMIN_USER_EMAIL: z.string().email().optional(),

    // NextAuth
    NEXTAUTH_URL: z.string().url(),
    NEXTAUTH_SECRET: z.string().min(1),

    // Domain Restriction
    ALLOWED_EMAIL_DOMAIN: z.string().min(1),

    // Optional Services
    RESEND_API_KEY: z.string().optional(),
    NEXT_PUBLIC_SLACK_TEAM_ID: z.string().optional(),
    NEXT_PUBLIC_ONELOGIN_DOMAIN: z.string().optional(),

    // Node Environment
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

/**
 * Validated environment variables
 * Use this instead of process.env to get type-safe environment access
 */
export const env = envSchema.parse({
    // Server-side only
    ...(typeof window === "undefined"
        ? {
            SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
            GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
            GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
            GOOGLE_SERVICE_ACCOUNT_EMAIL: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
            GOOGLE_PRIVATE_KEY: process.env.GOOGLE_PRIVATE_KEY,
            GOOGLE_ADMIN_USER_EMAIL: process.env.GOOGLE_ADMIN_USER_EMAIL,
            NEXTAUTH_URL: process.env.NEXTAUTH_URL,
            NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
            ALLOWED_EMAIL_DOMAIN: process.env.ALLOWED_EMAIL_DOMAIN,
            RESEND_API_KEY: process.env.RESEND_API_KEY,
        }
        : {}),

    // Public (client-side safe)
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SLACK_TEAM_ID: process.env.NEXT_PUBLIC_SLACK_TEAM_ID,
    NEXT_PUBLIC_ONELOGIN_DOMAIN: process.env.NEXT_PUBLIC_ONELOGIN_DOMAIN,

    NODE_ENV: process.env.NODE_ENV,
});

/**
 * Type-safe environment variable access
 */
export type Env = z.infer<typeof envSchema>;
