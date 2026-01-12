import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const team = searchParams.get('team');

    const supabase = await createClient();
    const session = await getUserSession();
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    // 1. Fetch Skill Catalog
    const { data: catalog, error: catalogError } = await supabase
        .from("skill_catalog")
        .select("*");

    if (catalogError) return new NextResponse(catalogError.message, { status: 500 });

    // 2. Fetch User Profiles (filtered by team if provided)
    let profileQuery = supabase.from("user_profiles").select("id, email, name, image, team");
    if (team && team !== "all") {
        profileQuery = profileQuery.eq("team", team);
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
