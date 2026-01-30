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
    const queue = [initialProfile.email.toLowerCase().trim()];

    // ---------------------------------------------------------
    // ITERATIVE DEEP CRAWL (Heals fractured organizational trees)
    // ---------------------------------------------------------
    while (queue.length > 0) {
        const currentEmail = queue.shift()!;
        if (processedEmails.has(currentEmail)) continue;
        processedEmails.add(currentEmail);

        // A. Get all identities (Seed, Auth, etc.) and names for this email
        const { data: identities } = await supabase
            .from('user_profiles')
            .select('id, name, email')
            .ilike('email', currentEmail);

        if (!identities || identities.length === 0) continue;

        const currentIds = identities.map(i => i.id);
        const currentNames = Array.from(new Set(
            identities
                .filter(i => i.name)
                .map(i => i.name.trim())
                .filter(Boolean)
        ));

        // Ensure all identities for this person are in reportIds
        currentIds.forEach(id => reportIds.add(id));

        // B. PRIMARY LINK: Recursive RPC for all matched IDs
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

        // C. FALLBACK LINK: Wide Name & Email-Prefix matching for "broken" links
        const emailPrefix = currentEmail.split('@')[0].replace(/[._]/g, ' ');
        const searchNames = new Set([...currentNames, emailPrefix]);

        for (const name of searchNames) {
            const parts = name.split(/\s+/).filter((p: string) => p.length > 1);
            if (parts.length === 0) continue;

            // Search for direct reports pointing to this name
            const firstLast = parts.length > 1 ? `%${parts[0]}%${parts[parts.length - 1]}%` : `%${name}%`;

            const { data: nameReports } = await supabase
                .from('user_profiles')
                .select('id, email, manager_name')
                .or(`manager_name.ilike."%${name}%",manager_name.ilike."${firstLast}"`);

            if (nameReports) {
                for (const report of nameReports) {
                    let isMatch = true;
                    if (report.manager_name && report.manager_name.length < 5) {
                        isMatch = currentNames.some(cn =>
                            cn.toLowerCase().includes(report.manager_name!.toLowerCase())
                        );
                    }

                    if (isMatch) {
                        if (!reportIds.has(report.id)) {
                            reportIds.add(report.id);
                        }
                        if (report.email && !processedEmails.has(report.email.toLowerCase().trim())) {
                            queue.push(report.email.toLowerCase().trim());
                        }
                    }
                }
            }
        }

        // D. IDENTITY RESOLUTION: Resolve emails for all newly found IDs to keep crawl moving
        const unresolvedIds = Array.from(reportIds);
        if (unresolvedIds.length > 0) {
            const { data: foundProfiles } = await supabase
                .from('user_profiles')
                .select('email')
                .in('id', unresolvedIds);

            if (foundProfiles) {
                foundProfiles.forEach(p => {
                    const em = p.email?.toLowerCase().trim();
                    if (em && !processedEmails.has(em)) {
                        queue.push(em);
                    }
                });
            }
        }
    }

    // E. FINAL EXPANSION: Ensure all IDs for every caught email are included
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
