import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";

export async function GET() {
    const supabase = await createClient();
    const session = await getUserSession();

    if (!session) {
        return NextResponse.json({ error: "No session found" });
    }

    try {
        const { count: usersCount } = await supabase.from("user_profiles").select("*", { count: 'exact', head: true });
        const { count: skillsCount } = await supabase.from("skill_catalog").select("*", { count: 'exact', head: true });
        const { count: userSkillsCount } = await supabase.from("user_skills").select("*", { count: 'exact', head: true });

        // Try a simple select to see if it fails
        const { data: testProfiles, error: profilesError } = await supabase.from("user_profiles").select("id, email, name").limit(5);

        return NextResponse.json({
            session: {
                user_id: session.user.id,
                email: session.user.email,
                role: session.user.role || (session.user as any).user_metadata?.role
            },
            counts: {
                user_profiles: usersCount,
                skill_catalog: skillsCount,
                user_skills: userSkillsCount
            },
            profilesError: profilesError ? {
                message: profilesError.message,
                code: profilesError.code,
                hint: profilesError.hint
            } : null,
            testProfiles: testProfiles || []
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message });
    }
}
