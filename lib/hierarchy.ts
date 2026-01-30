import { createClient } from "./supabase-server";

// Type for the result from get_all_reports RPC function
interface ReportRow {
    user_id: string;
    level: number;
}

// Type for manager in the chain
interface ManagerProfile {
    id: string;
    email: string;
    name: string;
    title: string | null;
    role: string;
    manager_id: string | null;
}

/**
 * Get all users in a manager's downline (all levels deep)
 * Returns array of user IDs including direct and indirect reports
 */
export async function getManagerDownline(userId: string): Promise<string[]> {
    const supabase = await createClient();

    // 1. Standard approach: Use the recursive RPC function (ID-based)
    const { data, error } = await supabase.rpc('get_all_reports', {
        manager_user_id: userId
    });

    let userIds: string[] = [];
    if (!error && data) {
        userIds = (data as ReportRow[]).map(row => row.user_id);
    }

    // 2. Fallback: If no reports were found via ID (count <= 0), 
    // try to find reports by matching the manager's Name.
    // This is a persistent fix for the "Seed ID vs Auth ID" mismatch.
    if (userIds.length === 0) {
        // First get this manager's name
        const { data: profile } = await supabase
            .from('user_profiles')
            .select('name')
            .eq('id', userId)
            .single();

        if (profile?.name) {
            // Find anyone whose manager_name matches
            const { data: nameReports } = await supabase
                .from('user_profiles')
                .select('id')
                .eq('manager_name', profile.name);

            if (nameReports && nameReports.length > 0) {
                userIds = nameReports.map(r => r.id);
                console.log(`[Hierarchy Fallback] Found ${userIds.length} reports for ${profile.name} via name-match.`);
            }
        }
    }

    if (error && userIds.length === 0) {
        console.error(`Error in get_all_reports for ${userId}:`, error);
        return [userId];
    }

    // Include the manager themselves and ensure uniqueness
    return Array.from(new Set([userId, ...userIds]));
}

/**
 * Check if a user is in another user's downline
 */
export async function isInDownline(managerId: string, userId: string): Promise<boolean> {
    const downline = await getManagerDownline(managerId);
    return downline.includes(userId);
}

/**
 * Get the manager chain for a user (upward hierarchy)
 * Returns array of ManagerProfile objects from direct manager to top-level
 */
export async function getManagerChain(userId: string): Promise<ManagerProfile[]> {
    const supabase = await createClient();

    // Use the RPC function for single-trip recursive lookup
    const { data, error } = await supabase.rpc('get_manager_chain', {
        target_user_id: userId
    });

    if (error) {
        console.error("Error fetching manager chain:", error);
        return [];
    }

    return (data as ManagerProfile[]) || [];
}

/**
 * Get direct reports for a manager (only 1 level)
 */
export async function getDirectReports(managerId: string): Promise<string[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('manager_id', managerId);

    if (error) {
        return [];
    }

    return data?.map((user: { id: string }) => user.id) || [];
}
