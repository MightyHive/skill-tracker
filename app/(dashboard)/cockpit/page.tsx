import { getUserSession } from "@/lib/supabase-server";
import { CockpitClient } from "@/components/cockpit/CockpitClient";

export default async function CockpitPage() {
    const session = await getUserSession();

    return <CockpitClient user={session!.user} />;
}
