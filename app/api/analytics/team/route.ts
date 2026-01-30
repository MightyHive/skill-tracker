import { NextResponse, NextRequest } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { getManagerDownline } from "@/lib/hierarchy";
import { withApiSecurity } from "@/lib/api-security";

export const dynamic = 'force-dynamic';

// TypeScript interfaces for Supabase query results
interface UserSkillQueryResult {
    skill_id: string;
    user_id: string;
    proficiency: number | null;
    want_to_learn: boolean;
    has_cert: boolean;
    skill_catalog: {
        id: string;
        name: string;
        category: string;
    } | null;
    user_profiles: {
        id: string;
        name: string;
        email: string;
        title: string | null;
    } | null;
}

interface UserDetail {
    id: string;
    name: string;
    email: string;
    title: string;
}

/**
 * GET /api/analytics/team
 * Fetches team skills analytics with RBAC and security wrapping.
 */
export const GET = withApiSecurity(
    async (request: NextRequest, { session }) => {
        const { searchParams } = new URL(request.url);
        const viewAsManager = searchParams.get('viewAsManager') === 'true';
        const allPeople = searchParams.get('allPeople') === 'true';

        const supabase = await createClient();
        const isAdmin = session?.user.role === "admin";

        // Use the is_manager flag as source of truth for manager status
        // (This flag is set in getUserSession and is true for both managers and admins)
        const isManager = session?.user.is_manager === true;

        // Determine which users to show
        let allowedUserIds: string[] | null = null;

        // Fetch reports if the user is a manager or admin
        const reports = await getManagerDownline(session!.user.id);

        // Security Logic:
        // 1. If user is a MANAGER (but not admin): 
        //    - Limit to team if !allPeople
        //    - Show all if allPeople (allowed since Find People is public anyway)
        // 2. If user is ADMIN:
        //    - Limit to team if viewAsManager (Nav toggle) OR !allPeople (Page toggle)
        //    - Else show all
        const shouldLimitToTeam = (isManager && !allPeople) || (isAdmin && (viewAsManager || !allPeople));

        if (shouldLimitToTeam) {
            allowedUserIds = reports;
        }

        // 1. Get all skills catalog
        const { data: skillCatalog, error: catalogError } = await supabase
            .from("skill_catalog")
            .select("*");

        if (catalogError) throw catalogError;

        // 2. Get all user skills with hierarchical filtering
        let skillsQuery = supabase
            .from("user_skills")
            .select(`
                *,
                skill_catalog (
                    id,
                    name,
                    category
                ),
                user_profiles!user_skills_user_id_fkey (
                    id,
                    name,
                    email,
                    title
                )
            `);

        if (allowedUserIds !== null) {
            skillsQuery = skillsQuery.in("user_id", allowedUserIds);
        }

        const { data: userSkills, error: skillsError } = await skillsQuery;
        if (skillsError) throw skillsError;

        const typedUserSkills = (userSkills || []) as UserSkillQueryResult[];

        // 3. Calculate scorecard metrics
        const certifiedSkills = new Map<string, Set<string>>();
        const expertSkills = new Map<string, Set<string>>();
        const advancedSkills = new Map<string, Set<string>>();
        const intermediateSkills = new Map<string, Set<string>>();
        const beginnerSkills = new Map<string, Set<string>>();
        const wantToLearnSkills = new Map<string, Set<string>>();

        typedUserSkills.forEach((us) => {
            const skillName = us.skill_catalog?.name || '';
            const userId = us.user_profiles?.id || us.user_id;

            if (us.has_cert) {
                if (!certifiedSkills.has(skillName)) certifiedSkills.set(skillName, new Set());
                certifiedSkills.get(skillName)!.add(userId);
            }

            if (us.proficiency === 4) {
                if (!expertSkills.has(skillName)) expertSkills.set(skillName, new Set());
                expertSkills.get(skillName)!.add(userId);
            }

            if (us.proficiency === 3) {
                if (!advancedSkills.has(skillName)) advancedSkills.set(skillName, new Set());
                advancedSkills.get(skillName)!.add(userId);
            }

            if (us.proficiency === 2) {
                if (!intermediateSkills.has(skillName)) intermediateSkills.set(skillName, new Set());
                intermediateSkills.get(skillName)!.add(userId);
            }

            if (us.proficiency === 1) {
                if (!beginnerSkills.has(skillName)) beginnerSkills.set(skillName, new Set());
                beginnerSkills.get(skillName)!.add(userId);
            }

            if (us.want_to_learn) {
                if (!wantToLearnSkills.has(skillName)) wantToLearnSkills.set(skillName, new Set());
                wantToLearnSkills.get(skillName)!.add(userId);
            }
        });

        const getTop10 = (skillMap: Map<string, Set<string>>) => {
            return Array.from(skillMap.entries())
                .map(([skill, users]) => ({ skill, count: users.size }))
                .sort((a, b) => b.count - a.count)
                .slice(0, 10);
        };

        const scorecards = {
            certified: {
                count: certifiedSkills.size,
                peopleCount: new Set(Array.from(certifiedSkills.values()).flatMap(s => Array.from(s))).size,
                top10: getTop10(certifiedSkills)
            },
            experts: {
                count: expertSkills.size,
                peopleCount: new Set(Array.from(expertSkills.values()).flatMap(s => Array.from(s))).size,
                top10: getTop10(expertSkills)
            },
            advanced: {
                count: advancedSkills.size,
                peopleCount: new Set(Array.from(advancedSkills.values()).flatMap(s => Array.from(s))).size,
                top10: getTop10(advancedSkills)
            },
            wantToLearn: {
                count: wantToLearnSkills.size,
                peopleCount: new Set(Array.from(wantToLearnSkills.values()).flatMap(s => Array.from(s))).size,
                top10: getTop10(wantToLearnSkills)
            }
        };

        // 4. Build skill matrix by category
        const categories = Array.from(new Set(skillCatalog?.map(s => s.category) || [])).sort();
        const skillMatrix = categories.map(category => {
            const categorySkills = skillCatalog?.filter(s => s.category === category) || [];

            const skills = categorySkills.map(skill => {
                const skillUserData = typedUserSkills.filter((us) => us.skill_id === skill.id);

                const mapToUserDetail = (us: UserSkillQueryResult): UserDetail => ({
                    id: us.user_profiles?.id || us.user_id,
                    name: us.user_profiles?.name || '',
                    email: us.user_profiles?.email || '',
                    title: us.user_profiles?.title || ''
                });

                return {
                    skillId: skill.id,
                    name: skill.name,
                    expert_count: skillUserData.filter(us => us.proficiency === 4).length,
                    advanced_count: skillUserData.filter(us => us.proficiency === 3).length,
                    intermediate_count: skillUserData.filter(us => us.proficiency === 2).length,
                    beginner_count: skillUserData.filter(us => us.proficiency === 1).length,
                    want_to_learn_count: skillUserData.filter(us => us.want_to_learn).length,
                    certified_count: skillUserData.filter(us => us.has_cert).length,
                    users: {
                        expert: skillUserData.filter(us => us.proficiency === 4).map(mapToUserDetail),
                        advanced: skillUserData.filter(us => us.proficiency === 3).map(mapToUserDetail),
                        wantToLearn: skillUserData.filter(us => us.want_to_learn).map(mapToUserDetail),
                        certified: skillUserData.filter(us => us.has_cert).map(mapToUserDetail),
                        intermediate: skillUserData.filter(us => us.proficiency === 2).map(mapToUserDetail),
                        beginner: skillUserData.filter(us => us.proficiency === 1).map(mapToUserDetail)
                    }
                };
            });

            return {
                category,
                skills: skills.sort((a, b) => b.expert_count + b.advanced_count - (a.expert_count + a.advanced_count))
            };
        });

        return NextResponse.json({ scorecards, skillMatrix });
    },
    {
        requireAuth: true,
        requireManager: false, // Access controlled by internal view logic
        rateLimitTier: 'authenticated'
    }
);
