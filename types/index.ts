// User and Profile Types
export interface User {
    id: string;
    email: string;
    name: string;
    image?: string;
    role: UserRole;
    is_manager?: boolean;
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
    manager_name?: string;  // Manager name from BigQuery (even if not linked)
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

// Enhanced User Skill Types with Details
export interface UserSkillWithDetails {
    skill_id: string;
    user_id: string;
    proficiency: 1 | 2 | 3 | 4 | null;
    want_to_learn: boolean;
    has_cert: boolean;
    user: {
        id: string;
        name: string;
        email: string;
        image?: string;
    };
}

// Proficiency Level Groups
export interface ProficiencyLevels {
    expert: UserSkillWithDetails[];      // Proficiency 4
    advanced: UserSkillWithDetails[];    // Proficiency 3
    intermediate: UserSkillWithDetails[]; // Proficiency 2
    beginner: UserSkillWithDetails[];    // Proficiency 1
    wantToLearn: UserSkillWithDetails[]; // want_to_learn = true
    certified: UserSkillWithDetails[];   // has_cert = true
}

// Enhanced Analytics Types
export interface DetailedSkillAnalytics {
    skill: SkillCatalog;
    totalUsers: number;
    proficiencyLevels: ProficiencyLevels;
}

export interface TeamSkillAnalytics {
    teams: Array<{
        team: string;
        memberCount: number;
        skillsCoverage: number;
    }>;
    skillsAnalytics: DetailedSkillAnalytics[];
    categoryCounts: Record<string, number>;
}

// Upload Types
export interface UploadResponse {
    publicUrl: string;
    path: string;
}

// Directory Search Types
export interface DirectoryUser {
    id: string;
    name: string;
    email: string;
    title?: string;
    department?: string;
}

// Impersonation Types
export interface ImpersonationSession {
    user: User;
    isImpersonating: boolean;
    actualAdminId?: string;
    isAdminImpersonating?: boolean;
}

// Certification with Details
export interface CertificationWithSkill extends Certification {
    skill_catalog?: {
        name: string;
        category: string;
    };
}

// Region Type
export type Region = "NAMER" | "EMEA" | "LATAM" | "APAC";

// Stat Card Types
export interface RegionalStats {
    region: Region;
    count: number;
    percentage: number;
}

export interface SkillCriterion {
    id: string;
    skillId: string;
    proficiencies: string[];
    learning: boolean;
    certified: boolean;
}

export interface Skill {
    id: string;
    name: string;
    category: string;
    description: string | null;
}

export interface Person {
    id: string;
    name: string;
    email: string;
    title: string | null;
    team: string | null;
    department: string | null;
    region: string | null;
    slack_id: string | null;
    user_skills?: Array<{
        proficiency: number;
        skill_id: string;
        has_cert: boolean;
        skill_catalog: {
            name: string;
        };
    }>;
}
