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

    // 1. Get initial manager info
    const { data: initialProfile } = await supabase
        .from('user_profiles')
        .select('email, name')
        .eq('id', userId)
        .single();

    if (!initialProfile) return [userId];

    const reportIds = new Set<string>([userId]);
    const processedEmails = new Set<string>();
    const queue = [initialProfile.email];

    // Iterative Deep Crawl
    while (queue.length > 0) {
        const currentEmail = queue.shift()!;
        if (processedEmails.has(currentEmail)) continue;
        processedEmails.add(currentEmail);

        // A. Get all identities (Seed, Auth, etc.) and names for this email
        const { data: identities } = await supabase
            .from('user_profiles')
            .select('id, name')
            .eq('email', currentEmail);

        if (!identities || identities.length === 0) continue;

        const currentIds = identities.map(i => i.id);
        const currentNames = Array.from(new Set(
            identities
                .filter(i => i.name)
                .map(i => i.name.trim())
                .filter(Boolean)
        ));

        // B. Search via Recursive RPC for all matched IDs
        for (const mId of currentIds) {
            const { data: rpcReports, error } = await supabase.rpc('get_all_reports', {
                manager_user_id: mId
            });
            if (!error && rpcReports) {
                (rpcReports as ReportRow[]).forEach(row => {
                    if (!reportIds.has(row.user_id)) {
                        reportIds.add(row.user_id);
                    }
                });
            }
        }

        // C. Search via Name (Loose) for broken manager_id links
        for (const name of currentNames) {
            // First try Exact Name match
            // Then try a looser match for people who might only have first/last name in BigQuery
            const parts = name.split(/\s+/);
            const firstLast = parts.length > 1 ? `%${parts[0]}%${parts[parts.length - 1]}%` : `%${name}%`;

            const { data: nameReports } = await supabase
                .from('user_profiles')
                .select('id, email')
                .or(`manager_name.ilike."%${name}%",manager_name.ilike."${firstLast}"`);

            if (nameReports) {
                for (const report of nameReports) {
                    if (!reportIds.has(report.id)) {
                        reportIds.add(report.id);
                    }
                    if (report.email && !processedEmails.has(report.email)) {
                        queue.push(report.email);
                    }
                }
            }
        }

        // D. Resolve Emails for ALL found IDs to ensure the crawl continues at next level
        // This is crucial to find reports of reports found via RPC
        const unresolvedIds = Array.from(reportIds);
        if (unresolvedIds.length > 0) {
            const { data: foundProfiles } = await supabase
                .from('user_profiles')
                .select('email')
                .in('id', unresolvedIds);

            if (foundProfiles) {
                foundProfiles.forEach(p => {
                    if (p.email && !processedEmails.has(p.email)) {
                        queue.push(p.email);
                    }
                });
            }
        }
    }

    // E. Final identity expansion: include all profiles for every email we caught
    const allEmails = Array.from(processedEmails);
    const { data: finalProfiles } = await supabase
        .from('user_profiles')
        .select('id')
        .in('email', allEmails);

    if (finalProfiles) {
        finalProfiles.forEach(p => reportIds.add(p.id));
    }

    return Array.from(reportIds);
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
