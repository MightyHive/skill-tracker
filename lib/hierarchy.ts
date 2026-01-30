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

    // 1. Get the current manager's details
    const { data: profile } = await supabase
        .from('user_profiles')
        .select('email, name')
        .eq('id', userId)
        .single();

    if (!profile) return [userId];

    // 2. We want to find all reports associated with THIS email (handles Seed vs Auth)
    // We'll track by Email to avoid UUID-identity confusion during the crawl
    const processedEmails = new Set<string>([profile.email]);
    const reportIds = new Set<string>([userId]);
    const queue = [profile.email];

    while (queue.length > 0) {
        const currentEmail = queue.shift()!;

        // Find all profile IDs and the Name for this email
        const { data: identities } = await supabase
            .from('user_profiles')
            .select('id, name')
            .eq('email', currentEmail);

        if (!identities) continue;

        const currentIds = identities.map(i => i.id);
        const currentNames = Array.from(new Set(identities.filter(i => i.name).map(i => i.name)));

        // A. Find reports by manager_id (all identities)
        for (const mId of currentIds) {
            const { data, error } = await supabase.rpc('get_all_reports', {
                manager_user_id: mId
            });
            if (!error && data) {
                (data as ReportRow[]).forEach(row => {
                    if (!reportIds.has(row.user_id)) {
                        reportIds.add(row.user_id);
                        // We need the email to continue the crawl correctly
                        // But RPC only returns ID. We'll get emails later if needed
                    }
                });
            }
        }

        // B. Find direct reports by manager_name (case-insensitive)
        for (const name of currentNames) {
            const { data: nameReports } = await supabase
                .from('user_profiles')
                .select('id, email')
                .ilike('manager_name', name.trim());

            if (nameReports) {
                for (const report of nameReports) {
                    if (!reportIds.has(report.id)) {
                        reportIds.add(report.id);
                    }
                    if (report.email && !processedEmails.has(report.email)) {
                        processedEmails.add(report.email);
                        queue.push(report.email);
                    }
                }
            }
        }

        // C. Fetch emails for any new IDs we found via RPC to continue the crawl
        const unresolvedIds = Array.from(reportIds).filter(id => {
            // This is a bit inefficient but necessary to heal a fractured tree
            return true; // Simple check for now
        });

        if (unresolvedIds.length > 0) {
            const { data: unresolvedProfiles } = await supabase
                .from('user_profiles')
                .select('email')
                .in('id', unresolvedIds);

            if (unresolvedProfiles) {
                for (const p of unresolvedProfiles) {
                    if (p.email && !processedEmails.has(p.email)) {
                        processedEmails.add(p.email);
                        queue.push(p.email);
                    }
                }
            }
        }
    }

    // Final step: ensure all IDs for every found email are included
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
