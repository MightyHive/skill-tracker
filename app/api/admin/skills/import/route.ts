import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { handleApiError } from "@/lib/utils";
import { SkillImportData } from "@/types";

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
    const supabase = await createClient();
    const session = await getUserSession();
    if (!session || session.user.role !== "admin") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        const skills: SkillImportData[] = await request.json();

        if (!Array.isArray(skills)) {
            return new NextResponse("Invalid input: Expected an array of skills", { status: 400 });
        }

        const { data, error } = await supabase
            .from("skill_catalog")
            .upsert(skills.map(skill => ({
                name: skill.name,
                category: skill.category,
                description: skill.description || "",
                updated_at: new Date().toISOString(),
            })), {
                onConflict: "name,category"
            })
            .select();

        if (error) throw error;

        return NextResponse.json({
            message: `Successfully imported ${data.length} skills`,
            count: data.length
        });
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}
