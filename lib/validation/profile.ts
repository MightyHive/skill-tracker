import { z } from "zod";

/**
 * Validation schemas for profile-related API endpoints
 */

// Update profile schema
export const updateProfileSchema = z.object({
    title: z.string().max(100).transform(val => val === "" ? null : val).optional().nullable(),
    team: z.string().max(100).transform(val => val === "" ? null : val).optional().nullable(),
    department: z.string().max(100).transform(val => val === "" ? null : val).optional().nullable(),
    country: z.string().max(100).transform(val => val === "" ? null : val).optional().nullable(),
    region: z.enum(["NAMER", "EMEA", "LATAM", "APAC"]).optional().nullable(),
    employee_id: z.string().max(50).transform(val => val === "" ? null : val).optional().nullable(),
    manager_id: z.union([
        z.string().uuid(),
        z.literal(""),
        z.null(),
        z.undefined()
    ]).transform(val => val === "" ? null : val).optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
