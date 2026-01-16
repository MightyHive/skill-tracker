/**
 * Central export point for all validation schemas
 * Import validation schemas from here in API routes
 */

export * from "./profile";
export * from "./skills";
export * from "./certifications";
export * from "./admin";

// Re-export commonly used validation utilities
export { z, type ZodError } from "zod";
