import { getUserSession } from "@/lib/supabase-server";
import { CockpitClient } from "@/components/cockpit/CockpitClient";

// Force dynamic rendering - no caching
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
    title: 'Team Compliance | Skills Tracker',
};

export default async function CockpitPage() {
    const session = await getUserSession();

    return <CockpitClient user={session!.user} />;
}
