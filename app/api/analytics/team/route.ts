import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function GET() {
    const supabaseAdmin = createAdminClient();
    const session = await getServerSession(authOptions);
    if (!session || !["manager", "admin"].includes(session.user.role)) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        // Fetch all user skills to aggregate
        const { data: userSkills, error: skillsError } = await supabaseAdmin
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

        return NextResponse.json({
            chartData,
            totalAssessments: userSkills.length,
        });
    } catch (error: any) {
        return new NextResponse(error.message, { status: 500 });
    }
}
