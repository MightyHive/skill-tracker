import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { getManagerDownline } from "@/lib/hierarchy";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const viewAsManager = searchParams.get('viewAsManager') === 'true';

    const supabase = await createClient();
    const session = await getUserSession();
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const isAdmin = session.user.role === "admin";
    const isManager = session.user.role === "manager";

    // Determine which users to show
    let allowedUserIds: string[] | null = null;

    // Check if user has reports
    const reports = await getManagerDownline(session.user.id);
    const hasReports = reports.length > 1;

    // Logic:
    // 1. If user is role 'manager', they ONLY see their downline
    // 2. If user is role 'admin' AND viewAsManager is true, they see their downline
    // 3. If user is role 'admin' AND viewAsManager is false, they see everyone
    // Logic:
    // 1. If user is strictly a 'manager', they ONLY see their downline.
    // 2. If user is an 'admin':
    //    - If viewAsManager is TRUE, they see their downline.
    //    - If viewAsManager is FALSE, they see everyone (allowedUserIds remains null).
    if (isManager || (isAdmin && viewAsManager)) {
        allowedUserIds = reports;
    }
    // If admin and !viewAsManager, allowedUserIds is null (see all)
    // If admin not in manager view, allowedUserIds stays null (see all users)

    // 1. Fetch Skill Catalog
    const { data: catalog, error: catalogError } = await supabase
        .from("skill_catalog")
        .select("*");

    if (catalogError) return new NextResponse(catalogError.message, { status: 500 });

    // 2. Fetch User Profiles (filtered by hierarchy if applicable)
    let profileQuery = supabase.from("user_profiles").select("id, email, name, image, team");

    if (allowedUserIds !== null) {
        profileQuery = profileQuery.in("id", allowedUserIds);
    }

    const { data: profiles, error: profileError } = await profileQuery;

    if (profileError) return new NextResponse(profileError.message, { status: 500 });

    // 3. Fetch all User Skills for visible profiles
    const profileIds = profiles.map(p => p.id);
    const { data: userSkills, error: skillsError } = await supabase
        .from("user_skills")
        .select("*")
        .in("user_id", profileIds);

    if (skillsError) return new NextResponse(skillsError.message, { status: 500 });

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
}
