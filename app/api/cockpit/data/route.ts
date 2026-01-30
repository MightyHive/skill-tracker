import { NextResponse, NextRequest } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { getManagerDownline } from "@/lib/hierarchy";
import { withApiSecurity } from "@/lib/api-security";

export const dynamic = 'force-dynamic';

/**
 * GET /api/cockpit/data
 * Aggregated team compliance data with security wrapping.
 */
export const GET = withApiSecurity(
    async (request: NextRequest, { session }) => {
        const { searchParams } = new URL(request.url);
        const viewAsManager = searchParams.get('viewAsManager') === 'true';

        const supabase = await createClient();
        const isAdmin = session?.user.role === "admin";

        // Use the is_manager flag as source of truth for manager status
        // (This flag is set in getUserSession and is true for both managers and admins)
        const isManager = session?.user.is_manager === true;

        // Determine which users to show
        let allowedUserIds: string[] | null = null;

        // Fetch reports if the user is a manager or admin viewing as manager
        // We call this to support both actual managers and admins in manager view
        const reports = await getManagerDownline(session!.user.id);

        // Security Logic:
        // 1. If user is a MANAGER (but not admin), they only see their downline.
        // 2. If user is ADMIN, they see ALL unless they explicitly chose 'viewAsManager'.
        if ((isManager && !isAdmin) || (isAdmin && viewAsManager)) {
            allowedUserIds = reports;
        }

        // 1. Fetch Skill Catalog
        const { data: catalog, error: catalogError } = await supabase
            .from("skill_catalog")
            .select("*");

        if (catalogError) throw catalogError;

        // 2. Fetch User Profiles (filtered by hierarchy if applicable)
        let profileQuery = supabase.from("user_profiles").select("id, email, name, image, team");

        if (allowedUserIds !== null) {
            profileQuery = profileQuery.in("id", allowedUserIds);
        }

        const { data: profiles, error: profileError } = await profileQuery;
        if (profileError) throw profileError;

        // 3. Fetch all User Skills for visible profiles
        const profileIds = profiles.map(p => p.id);
        const { data: userSkills, error: skillsError } = await supabase
            .from("user_skills")
            .select("*")
            .in("user_id", profileIds);

        if (skillsError) throw skillsError;

        // Aggregate Data
        const categories = Array.from(new Set(catalog.map(s => s.category))).sort();

        const cockpitData = categories.map(category => {
            const categorySkills = catalog.filter(s => s.category === category);
            const skillIds = categorySkills.map(s => s.id);

            // Calculate category-level progress
            const people = profiles.map(profile => {
                const informedSkills = userSkills.filter(us =>
                    us.user_id === profile.id &&
                    skillIds.includes(us.skill_id) &&
                    us.proficiency !== null
                );

                const totalSkillsInRange = skillIds.length;
                const informedCount = informedSkills.length;
                const progress = totalSkillsInRange > 0 ? Math.round((informedCount / totalSkillsInRange) * 100) : 0;

                return {
                    id: profile.id,
                    name: profile.name,
                    email: profile.email,
                    image: profile.image,
                    progress,
                    informedCount,
                    totalCount: totalSkillsInRange
                };
            });

            // Summary stats for the category
            const totalPeople = people.length;
            const totalInformed = people.reduce((acc, p) => acc + p.informedCount, 0);
            const totalPossibleInformed = totalPeople * skillIds.length;
            const avgCompletion = totalPossibleInformed > 0 ? Math.round((totalInformed / totalPossibleInformed) * 100) : 0;

            return {
                category,
                skillCount: skillIds.length,
                avgCompletion,
                informedCount: totalInformed,
                totalPossible: totalPossibleInformed,
                people: people.sort((a, b) => b.progress - a.progress)
            };
        });

        return NextResponse.json(cockpitData);
    },
    {
        requireAuth: true,
        requireManager: false, // Handled by internal logic
        rateLimitTier: 'authenticated'
    }
);
