import { z } from "zod";

/**
 * Validation schemas for skills-related API endpoints
 */

// Skill catalog schema
export const createSkillSchema = z.object({
    name: z.string().min(1, "Skill name is required").max(100),
    category: z.string().min(1, "Category is required").max(100),
    description: z.string().max(500).optional().nullable(),
    is_active: z.boolean().optional().default(true),
});

export const updateSkillSchema = z.object({
    name: z.string().min(1).max(100).optional(),
    category: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional().nullable(),
    is_active: z.boolean().optional(),
});

// User skill schema (proficiency levels)
export const updateUserSkillSchema = z.object({
    skill_id: z.string().uuid("Invalid skill ID"),
    proficiency: z.number().int().min(0).max(4).nullable().optional(),
    want_to_learn: z.boolean().optional(),
    has_cert: z.boolean().optional(),
});

export const bulkUpdateUserSkillsSchema = z.object({
    skills: z.array(updateUserSkillSchema).min(1, "At least one skill required"),
});

// Skill import schema
export const importSkillsSchema = z.object({
    skills: z.array(
        z.object({
            name: z.string().min(1).max(100),
            category: z.string().min(1).max(100),
            description: z.string().max(500).optional(),
        })
    ).min(1, "At least one skill required"),
});

export type CreateSkillInput = z.infer<typeof createSkillSchema>;
export type UpdateSkillInput = z.infer<typeof updateSkillSchema>;
export type UpdateUserSkillInput = z.infer<typeof updateUserSkillSchema>;
export type BulkUpdateUserSkillsInput = z.infer<typeof bulkUpdateUserSkillsSchema>;
export type ImportSkillsInput = z.infer<typeof importSkillsSchema>;
