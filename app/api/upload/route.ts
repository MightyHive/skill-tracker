import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase-server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
    const supabaseAdmin = createAdminClient();
    const session = await getServerSession(authOptions);
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        const formData = await request.formData();
        const file = formData.get("file") as File;
        const bucket = formData.get("bucket") as string || "certifications";

        if (!file) {
            return new NextResponse("No file uploaded", { status: 400 });
        }

        const fileExt = file.name.split(".").pop();
        const fileName = `${session.user.id}/${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { data, error } = await supabaseAdmin.storage
            .from(bucket)
            .upload(filePath, file, {
                cacheControl: "3600",
                upsert: true,
            });

        if (error) {
            return new NextResponse(error.message, { status: 500 });
        }

        const { data: { publicUrl } } = supabaseAdmin.storage
            .from(bucket)
            .getPublicUrl(filePath);

        return NextResponse.json({ url: publicUrl, path: filePath });
    } catch (error: any) {
        return new NextResponse(error.message, { status: 500 });
    }
}
