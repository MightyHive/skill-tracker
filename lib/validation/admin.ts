import { z } from "zod";

/**
 * Validation schemas for admin-related API endpoints
 */

// User management schemas
export const createUserSchema = z.object({
    email: z.string().email("Invalid email address"),
    name: z.string().min(1, "Name is required").max(200),
    role: z.enum(["team_member", "manager", "admin"]).default("team_member"),
    title: z.string().max(100).optional().nullable(),
    team: z.string().max(100).optional().nullable(),
    department: z.string().max(100).optional().nullable(),
    country: z.string().max(100).optional().nullable(),
    region: z.enum(["NAMER", "EMEA", "LATAM", "APAC"]).optional().nullable(),
    employee_id: z.string().max(50).optional().nullable(),
    manager_id: z.string().uuid().optional().nullable(),
});

export const updateUserSchema = z.object({
    name: z.string().min(1).max(200).optional(),
    role: z.enum(["team_member", "manager", "admin"]).optional(),
    title: z.string().max(100).optional().nullable(),
    team: z.string().max(100).optional().nullable(),
    department: z.string().max(100).optional().nullable(),
    country: z.string().max(100).optional().nullable(),
    region: z.enum(["NAMER", "EMEA", "LATAM", "APAC"]).optional().nullable(),
    employee_id: z.string().max(50).optional().nullable(),
    manager_id: z.string().uuid().optional().nullable(),
});

// Impersonation schema
export const impersonateUserSchema = z.object({
    targetUserId: z.string().uuid("Invalid user ID"),
});

// Directory search schema
export const directorySearchSchema = z.object({
    query: z.string().min(1, "Search query is required").max(100),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ImpersonateUserInput = z.infer<typeof impersonateUserSchema>;
export type DirectorySearchInput = z.infer<typeof directorySearchSchema>;
