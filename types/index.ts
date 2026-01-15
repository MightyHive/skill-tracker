// User and Profile Types
export interface User {
    id: string;
    email: string;
    name: string;
    image?: string;
    role: UserRole;
}

export type UserRole = "team_member" | "manager" | "admin";

export interface UserProfile {
    id: string;
    email: string;
    name: string;
    image?: string;
    role: UserRole;
    title?: string;
    team?: string;
    department?: string;
    country?: string;
    region?: string;
    employee_id?: string;
    manager_id?: string;
    manager?: {
        name: string;
    };
    profile_completeness: number;
    created_at?: string;
    updated_at?: string;
}

export type ViewMode = "admin" | "manager";

export interface UserSession {
    user: User;
}

// Skill Types
export interface SkillCatalog {
    id: string;
    name: string;
    category: string;
    description?: string;
    is_active?: boolean;
    created_at?: string;
}

export interface SkillUsageStats {
    usersWithExperience: number;
    usersWantingToLearn: number;
    totalUsers: number;
}

export interface UserSkill {
    user_id: string;
    skill_id: string;
    proficiency?: number | null;
    want_to_learn: boolean;
    has_cert: boolean;
    updated_at?: string;
}

export interface SkillWithAssessment extends SkillCatalog {
    assessment?: UserSkill;
}

// Certification Types
export interface Certification {
    id: string;
    user_id: string;
    skill_id?: string;
    certification_name: string;
    issuing_organization?: string;
    issue_date?: string;
    expiry_date?: string;
    file_url?: string;
    created_at?: string;
    updated_at?: string;
}

// API Response Types
export interface ApiResponse<T = unknown> {
    data?: T;
    error?: string;
    message?: string;
}

export interface ApiError {
    message: string;
    status: number;
    code?: string;
}

// Analytics Types
export interface TeamAnalytics {
    team: string;
    member_count: number;
    skills_coverage: Record<string, number>;
    top_skills: Array<{ skill: string; count: number }>;
}

export interface SkillAnalytics {
    skill_name: string;
    category: string;
    total_users: number;
    proficiency_distribution: Record<number, number>;
}

// Search and Filter Types
export interface SearchFilters {
    search?: string;
    category?: string;
    status?: "all" | "informed" | "not-informed" | "want-to-learn" | "certified";
    team?: string;
    skillId?: string;
    proficiency?: number;
}

export interface PeopleSearchResult {
    id: string;
    name: string;
    email: string;
    title?: string;
    team?: string;
    department?: string;
    user_skills: Array<{
        proficiency: number;
        skill_id: string;
        skill_catalog: {
            name: string;
        };
    }>;
}

// Form Data Types
export interface ProfileFormData {
    title: string;
    team: string;
    department: string;
    country: string;
    region: string;
    employee_id: string;
    manager_id?: string;
}

export interface SkillImportData {
    name: string;
    category: string;
    description?: string;
}
