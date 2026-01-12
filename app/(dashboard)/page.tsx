import { getUserSession } from "@/lib/supabase-server";
import { HomeClient } from "@/components/home/HomeClient";

export const dynamic = 'force-dynamic';

export default async function HomePage() {
    const session = await getUserSession();

    return <HomeClient user={session!.user} />;
}
