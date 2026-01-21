import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { getManagerDownline } from "@/lib/hierarchy";
import { handleApiError } from "@/lib/utils";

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

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const viewAsManager = searchParams.get('viewAsManager') === 'true';

    const supabase = await createClient();
    const session = await getUserSession();
    if (!session || !["manager", "admin"].includes(session.user.role)) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const isAdmin = session.user.role === "admin";
    const isManager = session.user.role === "manager";
    const allPeople = searchParams.get('allPeople') === 'true';

    // Check if user has reports to determine if they are actually a manager
    const reports = await getManagerDownline(session.user.id);
    const hasReports = reports.length > 1; // getManagerDownline includes the user themselves

    // Determine which users to show
    let allowedUserIds: string[] | null = null;

    // Logic: 
    // 1. If 'allPeople' is true (and user is admin), allowedUserIds remains null (show all).
    // 2. If 'allPeople' is false OR user is restricted (manager), show downline.
    // 3. We also respect 'viewAsManager' param from client if provided, treating it as !allPeople.

    // If user is Admin and explicitly wants specific view:
    const showTeamOnly = !allPeople || viewAsManager || isManager;

    if (showTeamOnly) {
        // If admin/manager wants team only, but has no reports, they see empty/self?
        // getManagerDownline returns [self] if no reports.
        if (isAdmin && !allPeople && !viewAsManager) {
            // Admin in Admin mode, viewing "My Team" (toggle off) -> Show team.
            allowedUserIds = reports;
        } else if (isManager || viewAsManager) {
            // Manager or Admin-in-Manager-Mode -> Show team.
            allowedUserIds = reports;
        } else {
            // Admin in Admin mode, allPeople=true (default?) -> Show all.
            // (allowedUserIds stays null)
        }
    }

    // Simplified logic:
    // If strictly manager, always limit.
    // If admin:
    //   - If viewAsManager (Nav toggle) is true -> limit to team.
    //   - If allPeople (Page toggle) is false -> limit to team.
    //   - Else -> show all.

    const shouldLimitToTeam = isManager || (isAdmin && (viewAsManager || !allPeople));

    if (shouldLimitToTeam) {
        allowedUserIds = reports;
    }
    // If allPeople is true or (admin and !viewAsManager), allowedUserIds stays null (see all)

    try {
        // Get all skills catalog
        const { data: skillCatalog, error: catalogError } = await supabase
            .from("skill_catalog")
            .select("*");

        if (catalogError) throw catalogError;

        // Get all user skills with filtering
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

        // Type assertion for query results
        const typedUserSkills = (userSkills || []) as UserSkillQueryResult[];

        // Calculate scorecard metrics
        const certifiedSkills = new Map<string, Set<string>>();
        const expertSkills = new Map<string, Set<string>>();
        const advancedSkills = new Map<string, Set<string>>();
        const intermediateSkills = new Map<string, Set<string>>();
        const beginnerSkills = new Map<string, Set<string>>();
        const wantToLearnSkills = new Map<string, Set<string>>();

        typedUserSkills.forEach((us) => {
            const skillName = us.skill_catalog?.name || '';
            const userId = us.user_profiles?.id || us.user_id;

            // Certified skills
            if (us.has_cert) {
                if (!certifiedSkills.has(skillName)) {
                    certifiedSkills.set(skillName, new Set());
                }
                certifiedSkills.get(skillName)!.add(userId);
            }

            // Expert skills
            if (us.proficiency === 4) {
                if (!expertSkills.has(skillName)) {
                    expertSkills.set(skillName, new Set());
                }
                expertSkills.get(skillName)!.add(userId);
            }

            // Advanced skills
            if (us.proficiency === 3) {
                if (!advancedSkills.has(skillName)) {
                    advancedSkills.set(skillName, new Set());
                }
                advancedSkills.get(skillName)!.add(userId);
            }

            // Intermediate skills
            if (us.proficiency === 2) {
                if (!intermediateSkills.has(skillName)) {
                    intermediateSkills.set(skillName, new Set());
                }
                intermediateSkills.get(skillName)!.add(userId);
            }

            // Beginner skills
            if (us.proficiency === 1) {
                if (!beginnerSkills.has(skillName)) {
                    beginnerSkills.set(skillName, new Set());
                }
                beginnerSkills.get(skillName)!.add(userId);
            }

            // Want to learn
            if (us.want_to_learn) {
                if (!wantToLearnSkills.has(skillName)) {
                    wantToLearnSkills.set(skillName, new Set());
                }
                wantToLearnSkills.get(skillName)!.add(userId);
            }
        });

        // Convert to top 10 arrays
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

        // Build skill matrix by category
        const categories = Array.from(new Set(skillCatalog?.map(s => s.category) || [])).sort();
        const skillMatrix = categories.map(category => {
            const categorySkills = skillCatalog?.filter(s => s.category === category) || [];

            const skills = categorySkills.map(skill => {
                const skillUserData = typedUserSkills.filter((us) => us.skill_id === skill.id);

                const expertUsers = skillUserData.filter((us) => us.proficiency === 4);
                const advancedUsers = skillUserData.filter((us) => us.proficiency === 3);
                const intermediateUsers = skillUserData.filter((us) => us.proficiency === 2);
                const beginnerUsers = skillUserData.filter((us) => us.proficiency === 1);
                const wantToLearnUsers = skillUserData.filter((us) => us.want_to_learn);
                const certifiedUsers = skillUserData.filter((us) => us.has_cert);

                const mapToUserDetail = (us: UserSkillQueryResult): UserDetail => ({
                    id: us.user_profiles?.id || us.user_id,
                    name: us.user_profiles?.name || '',
                    email: us.user_profiles?.email || '',
                    title: us.user_profiles?.title || ''
                });

                return {
                    skillId: skill.id,
                    name: skill.name,
                    expert_count: expertUsers.length,
                    advanced_count: advancedUsers.length,
                    intermediate_count: intermediateUsers.length,
                    beginner_count: beginnerUsers.length,
                    want_to_learn_count: wantToLearnUsers.length,
                    certified_count: certifiedUsers.length,
                    // Store user details for the drawer
                    users: {
                        expert: expertUsers.map(mapToUserDetail),
                        advanced: advancedUsers.map(mapToUserDetail),
                        wantToLearn: wantToLearnUsers.map(mapToUserDetail),
                        certified: certifiedUsers.map(mapToUserDetail),
                        intermediate: intermediateUsers.map(mapToUserDetail),
                        beginner: beginnerUsers.map(mapToUserDetail)
                    }
                };
            });

            return {
                category,
                skills: skills.sort((a, b) => b.expert_count + b.advanced_count - (a.expert_count + a.advanced_count))
            };
        });

        return NextResponse.json({
            scorecards,
            skillMatrix
        });
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}
