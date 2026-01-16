import { z } from "zod";

/**
 * Validation schemas for profile-related API endpoints
 */

// Update profile schema
export const updateProfileSchema = z.object({
    title: z.string().max(100).optional().nullable(),
    team: z.string().max(100).optional().nullable(),
    department: z.string().max(100).optional().nullable(),
    country: z.string().max(100).optional().nullable(),
    region: z.enum(["NAMER", "EMEA", "LATAM", "APAC"]).optional().nullable(),
    employee_id: z.string().max(50).optional().nullable(),
    manager_id: z.string().uuid().optional().nullable(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
