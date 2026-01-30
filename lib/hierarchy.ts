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

    // 1. Get the current user's details to find all "identities" (Live Auth vs Seeded)
    const { data: profile } = await supabase
        .from('user_profiles')
        .select('email, name')
        .eq('id', userId)
        .single();

    if (!profile) return [userId];

    // 2. Identify all possible IDs for this manager (handles Seed vs Auth mismatch)
    const { data: allIdentities } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('email', profile.email);

    const managerIds = allIdentities?.map(i => i.id) || [userId];
    const results = new Set<string>([userId]);

    // 3. For each identity, fetch the recursive downline from the DB
    for (const mId of managerIds) {
        const { data, error } = await supabase.rpc('get_all_reports', {
            manager_user_id: mId
        });

        if (!error && data) {
            (data as ReportRow[]).forEach(row => results.add(row.user_id));
        }
    }

    // 4. Fallback: Bridge the gap via Manager Name if the tree is still fractured
    // Search for direct reports using the manager's Name
    const { data: nameReports } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('manager_name', profile.name);

    if (nameReports) {
        for (const report of nameReports) {
            if (!results.has(report.id)) {
                results.add(report.id);
                // Deep Crawl: Recursively get reports for this person too
                // This ensures we see Matt AND Prats
                const downline = await getManagerDownline(report.id);
                downline.forEach(id => results.add(id));
            }
        }
    }

    return Array.from(results);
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
