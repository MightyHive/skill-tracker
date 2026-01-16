import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { handleApiError } from "@/lib/utils";

export const dynamic = 'force-dynamic';

export async function GET(
    request: Request,
    { params }: { params: { id: string } }
) {
    const supabase = await createClient();
    const session = await getUserSession();
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    if (session.user.id !== params.id && !["manager", "admin"].includes(session.user.role)) {
        return new NextResponse("Forbidden", { status: 403 });
    }

    const { data, error } = await supabase
        .from("user_certifications")
        .select("*")
        .eq("user_id", params.id)
        .order("expiry_date", { ascending: true });

    if (error) {
        return new NextResponse(error.message, { status: 500 });
    }

    return NextResponse.json(data);
}

export async function POST(
    request: Request,
    { params }: { params: { id: string } }
) {
    try {
        const supabase = await createClient();
        const session = await getUserSession();
        if (!session) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        if (session.user.id !== params.id) {
            return new NextResponse("Forbidden", { status: 403 });
        }

        const body = await request.json();
        const {
            id,
            skill_id,
            certification_name,
            issuing_organization,
            issue_date,
            expiry_date,
            credential_id,
            verification_url,
            file_url
        } = body;

        const certData = {
            ...(id && { id }), // Only include ID if it exists
            user_id: params.id,
            skill_id: skill_id || null,
            certification_name,
            issuing_organization: issuing_organization || null,
            issue_date: issue_date || null,
            expiry_date: expiry_date || null,
            credential_id: credential_id || null,
            verification_url: verification_url || null,
            file_url: file_url || null,
            updated_at: new Date().toISOString(),
        };

        const { data, error } = await supabase
            .from("user_certifications")
            .upsert(certData)
            .select()
            .single();

        if (error) {
            return new NextResponse(JSON.stringify({
                error: 'Database error',
                message: error.message,
                code: error.code,
                details: error.details,
                hint: error.hint
            }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        // Sync with user_skills if skill_id is provided
        if (skill_id) {
            await supabase
                .from("user_skills")
                .upsert({
                    user_id: params.id,
                    skill_id,
                    has_cert: true,
                    updated_at: new Date().toISOString(),
                }, {
                    onConflict: "user_id,skill_id"
                });
        }

        return NextResponse.json(data);
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(JSON.stringify({
            error: 'Server error',
            message,
        }), {
            status,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
