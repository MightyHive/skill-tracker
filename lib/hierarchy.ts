import { createClient } from "./supabase-server";

/**
 * Get all users in a manager's downline (all levels deep)
 * Returns array of user IDs including direct and indirect reports
 */
export async function getManagerDownline(userId: string): Promise<string[]> {
    const supabase = await createClient();

    // Use the recursive CTE function to get all reports
    const { data, error } = await supabase.rpc('get_all_reports', {
        manager_user_id: userId
    });

    if (error) {
        console.error('Error fetching manager downline:', error);
        return [];
    }

    // Extract user IDs from the result
    const userIds = data?.map((row: any) => row.user_id) || [];

    // Include the manager themselves in the list
    return [userId, ...userIds];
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
 * Returns array of UserProfile objects from direct manager to top-level
 */
export async function getManagerChain(userId: string): Promise<any[]> {
    const supabase = await createClient();
    const chain: any[] = [];
    let currentUserId = userId;
    let iterations = 0;
    const maxIterations = 20; // Prevent infinite loops

    while (iterations < maxIterations) {
        const { data: user, error } = await supabase
            .from('user_profiles')
            .select('id, email, name, title, manager_id')
            .eq('id', currentUserId)
            .single();

        if (error || !user || !user.manager_id) {
            break;
        }

        // Fetch the manager
        const { data: manager, error: managerError } = await supabase
            .from('user_profiles')
            .select('id, email, name, title, role, manager_id')
            .eq('id', user.manager_id)
            .single();

        if (managerError || !manager) {
            break;
        }

        chain.push(manager);
        currentUserId = manager.id;
        iterations++;
    }

    return chain;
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
        console.error('Error fetching direct reports:', error);
        return [];
    }

    return data?.map((user: { id: string }) => user.id) || [];
}
