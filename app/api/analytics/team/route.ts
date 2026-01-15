import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { getManagerDownline } from "@/lib/hierarchy";

export const dynamic = 'force-dynamic';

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

    // Determine which users to show based on role and view mode
    let allowedUserIds: string[] | null = null;

    if ((isAdmin && viewAsManager) || isManager) {
        // Get manager's downline
        allowedUserIds = await getManagerDownline(session.user.id);
    }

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

        // Calculate scorecard metrics
        const certifiedSkills = new Map();
        const expertSkills = new Map();
        const advancedSkills = new Map();
        const intermediateSkills = new Map();
        const beginnerSkills = new Map();
        const wantToLearnSkills = new Map();

        userSkills.forEach((us: any) => {
            const skillName = us.skill_catalog?.name || '';
            const userId = us.user_profiles?.id || us.user_id;

            // Certified skills
            if (us.has_cert) {
                if (!certifiedSkills.has(skillName)) {
                    certifiedSkills.set(skillName, new Set());
                }
                certifiedSkills.get(skillName).add(userId);
            }

            // Expert skills
            if (us.proficiency === 4) {
                if (!expertSkills.has(skillName)) {
                    expertSkills.set(skillName, new Set());
                }
                expertSkills.get(skillName).add(userId);
            }

            // Advanced skills
            if (us.proficiency === 3) {
                if (!advancedSkills.has(skillName)) {
                    advancedSkills.set(skillName, new Set());
                }
                advancedSkills.get(skillName).add(userId);
            }

            // Intermediate skills
            if (us.proficiency === 2) {
                if (!intermediateSkills.has(skillName)) {
                    intermediateSkills.set(skillName, new Set());
                }
                intermediateSkills.get(skillName).add(userId);
            }

            // Beginner skills
            if (us.proficiency === 1) {
                if (!beginnerSkills.has(skillName)) {
                    beginnerSkills.set(skillName, new Set());
                }
                beginnerSkills.get(skillName).add(userId);
            }

            // Want to learn
            if (us.want_to_learn) {
                if (!wantToLearnSkills.has(skillName)) {
                    wantToLearnSkills.set(skillName, new Set());
                }
                wantToLearnSkills.get(skillName).add(userId);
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
        const categories = Array.from(new Set(skillCatalog.map(s => s.category))).sort();
        const skillMatrix = categories.map(category => {
            const categorySkills = skillCatalog.filter(s => s.category === category);

            const skills = categorySkills.map(skill => {
                const skillUserData = userSkills.filter((us: any) => us.skill_id === skill.id);

                const expertUsers = skillUserData.filter((us: any) => us.proficiency === 4);
                const advancedUsers = skillUserData.filter((us: any) => us.proficiency === 3);
                const intermediateUsers = skillUserData.filter((us: any) => us.proficiency === 2);
                const beginnerUsers = skillUserData.filter((us: any) => us.proficiency === 1);
                const wantToLearnUsers = skillUserData.filter((us: any) => us.want_to_learn);
                const certifiedUsers = skillUserData.filter((us: any) => us.has_cert);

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
                        expert: expertUsers.map((us: any) => ({
                            id: us.user_profiles?.id || us.user_id,
                            name: us.user_profiles?.name || '',
                            email: us.user_profiles?.email || '',
                            title: us.user_profiles?.title || ''
                        })),
                        advanced: advancedUsers.map((us: any) => ({
                            id: us.user_profiles?.id || us.user_id,
                            name: us.user_profiles?.name || '',
                            email: us.user_profiles?.email || '',
                            title: us.user_profiles?.title || ''
                        })),
                        wantToLearn: wantToLearnUsers.map((us: any) => ({
                            id: us.user_profiles?.id || us.user_id,
                            name: us.user_profiles?.name || '',
                            email: us.user_profiles?.email || '',
                            title: us.user_profiles?.title || ''
                        })),
                        certified: certifiedUsers.map((us: any) => ({
                            id: us.user_profiles?.id || us.user_id,
                            name: us.user_profiles?.name || '',
                            email: us.user_profiles?.email || '',
                            title: us.user_profiles?.title || ''
                        })),
                        intermediate: intermediateUsers.map((us: any) => ({
                            id: us.user_profiles?.id || us.user_id,
                            name: us.user_profiles?.name || '',
                            email: us.user_profiles?.email || '',
                            title: us.user_profiles?.title || ''
                        })),
                        beginner: beginnerUsers.map((us: any) => ({
                            id: us.user_profiles?.id || us.user_id,
                            name: us.user_profiles?.name || '',
                            email: us.user_profiles?.email || '',
                            title: us.user_profiles?.title || ''
                        }))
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
    } catch (error: any) {
        console.error('Analytics error:', error);
        return new NextResponse(error.message, { status: 500 });
    }
}
