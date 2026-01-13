import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";

export const dynamic = 'force-dynamic';

export async function GET() {
    const supabase = await createClient();
    const session = await getUserSession();
    if (!session || !["manager", "admin"].includes(session.user.role)) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        // Fetch all user skills to aggregate
        const { data: userSkills, error: skillsError } = await supabase
            .from("user_skills")
            .select(`
        proficiency,
        skill_id,
        skill_catalog (
          name,
          category
        )
      `)
            .gt("proficiency", 0);

        if (skillsError) throw skillsError;

        // Aggregate by category
        const categoryStats = userSkills.reduce((acc: any, curr: any) => {
            const cat = curr.skill_catalog.category;
            if (!acc[cat]) {
                acc[cat] = { total: 0, count: 0, sum: 0 };
            }
            acc[cat].count += 1;
            acc[cat].sum += curr.proficiency;
            return acc;
        }, {});

        const chartData = Object.keys(categoryStats).map(cat => ({
            category: cat,
            average: Number((categoryStats[cat].sum / categoryStats[cat].count).toFixed(1)),
            count: categoryStats[cat].count
        }));

        const totalSum = userSkills.reduce((acc: number, curr: any) => acc + curr.proficiency, 0);
        const globalAverage = userSkills.length > 0 ? Number((totalSum / userSkills.length).toFixed(1)) : 0;

        return NextResponse.json({
            chartData,
            totalAssessments: userSkills.length,
            globalAverage
        });
    } catch (error: any) {
        return new NextResponse(error.message, { status: 500 });
    }
}
