import { AnalyticsClient } from "@/components/analytics/AnalyticsClient";
import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";

export default async function AnalyticsPage() {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

    // Allow access if user is manager/admin OR if admin is impersonating
    const isAuthorized = ["manager", "admin"].includes(session.user.role) || (session as any).isAdminImpersonating;

    if (!isAuthorized) {
        redirect("/");
    }

    return <AnalyticsClient user={session.user} />;
}
