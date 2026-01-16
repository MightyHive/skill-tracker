import { z } from "zod";

/**
 * Validation schemas for certifications-related API endpoints
 */

export const createCertificationSchema = z.object({
    skill_id: z.string().uuid("Invalid skill ID").optional().nullable(),
    certification_name: z.string().min(1, "Certification name is required").max(200),
    issuing_organization: z.string().max(200).optional().nullable(),
    issue_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)").optional().nullable(),
    expiry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)").optional().nullable(),
    credential_id: z.string().max(200).optional().nullable(),
    verification_url: z.string().url("Invalid URL").max(500).optional().nullable(),
    file_url: z.string().url("Invalid URL").max(500).optional().nullable(),
});

export const updateCertificationSchema = z.object({
    skill_id: z.string().uuid().optional().nullable(),
    certification_name: z.string().min(1).max(200).optional(),
    issuing_organization: z.string().max(200).optional().nullable(),
    issue_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
    expiry_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
    credential_id: z.string().max(200).optional().nullable(),
    verification_url: z.string().url().max(500).optional().nullable(),
    file_url: z.string().url().max(500).optional().nullable(),
});

export type CreateCertificationInput = z.infer<typeof createCertificationSchema>;
export type UpdateCertificationInput = z.infer<typeof updateCertificationSchema>;
