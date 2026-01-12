import { AnalyticsClient } from "@/components/analytics/AnalyticsClient";
import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";

export default async function AnalyticsPage() {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

    if (!["manager", "admin"].includes(session.user.role)) {
        redirect("/");
    }

    return <AnalyticsClient user={session.user} />;
}
