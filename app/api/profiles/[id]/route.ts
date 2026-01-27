import { NextResponse } from "next/server";
import { createClient, getUserSession } from "@/lib/supabase-server";
import { handleApiError } from "@/lib/utils";
import { validateRequest } from "@/lib/validate-request";
import { updateProfileSchema } from "@/lib/validation";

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


    try {
        if (session.user.id !== params.id && !["manager", "admin"].includes(session.user.role)) {
            return new NextResponse("Forbidden", { status: 403 });
        }

        // Fetch user profile with optional manager info
        const { data, error } = await supabase
            .from("user_profiles")
            .select(`
                id, email, name, image, role, title, team, department, 
                country, region, employee_id, manager_id, manager_name,
                profile_completeness, created_at, updated_at,
                manager:user_profiles!manager_id(name)
            `)
            .eq("id", params.id)
            .single();

        // RECOVERY LOGIC: If profile not found by ID, but user is logged in, try to find by EMAIL and recover
        if ((error && error.code === 'PGRST116') || !data) {
            // Check if we can find the user by email (e.g. manually seeded case)
            if (session.user.id === params.id && session.user.email) {
                // Use admin client to bypass RLS for recovery check
                const { createClient: createAdminClient } = await import('@supabase/supabase-js');
                const adminClient = createAdminClient(
                    process.env.NEXT_PUBLIC_SUPABASE_URL!,
                    process.env.SUPABASE_SERVICE_ROLE_KEY!,
                    { auth: { persistSession: false, autoRefreshToken: false } }
                );

                const { data: lostProfile } = await adminClient
                    .from("user_profiles")
                    .select('*')
                    .ilike('email', session.user.email)
                    .single();

                if (lostProfile) {
                    console.log(`[Profile Recovery] Found detached profile for ${session.user.email}. Migrating ${lostProfile.id} -> ${session.user.id}`);

                    // 1. Rename old profile email to allow new profile insertion (Unique constraint)
                    const tempEmail = `migrated_${Date.now()}_${lostProfile.email}`;
                    const { error: renameError } = await adminClient
                        .from('user_profiles')
                        .update({ email: tempEmail })
                        .eq('id', lostProfile.id);

                    if (renameError) {
                        console.error('[Profile Recovery] Failed to rename old profile:', renameError);
                        throw renameError;
                    }

                    // 2. Insert new profile with correct ID and Original Email
                    const newProfileData = { ...lostProfile, id: session.user.id, email: session.user.email }; // Ensure email is correct
                    const { error: insertError } = await adminClient
                        .from('user_profiles')
                        .insert(newProfileData);

                    if (insertError) {
                        console.error('[Profile Recovery] Failed to insert new profile:', insertError);
                        // Attempt rollback
                        await adminClient.from('user_profiles').update({ email: session.user.email }).eq('id', lostProfile.id);
                        throw insertError;
                    }

                    // 3. Move related data to new ID
                    // Move Skills
                    await adminClient.from('user_skills')
                        .update({ user_id: session.user.id })
                        .eq('user_id', lostProfile.id);

                    // Move Certifications
                    await adminClient.from('user_certifications')
                        .update({ user_id: session.user.id })
                        .eq('user_id', lostProfile.id);

                    // Move Management relationships (if this user was a manager)
                    await adminClient.from('user_profiles')
                        .update({ manager_id: session.user.id })
                        .eq('manager_id', lostProfile.id);

                    // 4. Delete old profile (now empty of relations and with temp email)
                    await adminClient.from('user_profiles').delete().eq('id', lostProfile.id);

                    console.log('[Profile Recovery] Successfully migrated profile.');
                    return NextResponse.json(newProfileData);
                }
            }
        }

        if (error) {
            console.error("Profile fetch error:", {
                userId: params.id,
                error: error.message,
                code: error.code,
                details: error.details
            });
            throw error;
        }

        if (!data) {
            return new NextResponse("Profile not found", { status: 404 });
        }

        return NextResponse.json(data);
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}

export async function PATCH(
    request: Request,
    { params }: { params: { id: string } }
) {
    const supabase = await createClient();
    const session = await getUserSession();
    if (!session) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    try {
        if (session.user.id !== params.id) {
            return new NextResponse("Forbidden", { status: 403 });
        }

        // Validate request body
        const validation = await validateRequest(request, updateProfileSchema);
        if (validation.error) {
            return validation.error;
        }

        const { title, team, department, country, region, employee_id, manager_id } = validation.data;

        // Calculate profile completeness
        // Fields that count towards completion: title, team, department, country, region, employee_id, manager_id
        const fields = [title, team, department, country, region, employee_id, manager_id];
        const filledFields = fields.filter(f => f && typeof f === 'string' && f.trim() !== "").length;
        const profile_completeness = Math.round((filledFields / fields.length) * 100);

        const { data, error } = await supabase
            .from("user_profiles")
            .update({
                title,
                team,
                department,
                country,
                region,
                employee_id,
                manager_id,
                profile_completeness,
                updated_at: new Date().toISOString(),
            })
            .eq("id", params.id)
            .select()
            .single();

        if (error) {
            throw error;
        }

        return NextResponse.json(data);
    } catch (error) {
        const { message, status } = handleApiError(error);
        return new NextResponse(message, { status });
    }
}
