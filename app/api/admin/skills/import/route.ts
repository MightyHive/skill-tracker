import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { getServerSession } from "next-auth";
import { authOptions } from "../../../auth/[...nextauth]/route";

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "admin") {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        const skills = await request.json();

        if (!Array.isArray(skills)) {
            return new NextResponse("Invalid input: Expected an array of skills", { status: 400 });
        }

        const { data, error } = await supabaseAdmin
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
    } catch (error: any) {
        return new NextResponse(error.message, { status: 500 });
    }
}
