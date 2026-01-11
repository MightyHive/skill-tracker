import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import { AnalyticsClient } from "@/components/analytics/AnalyticsClient";
import { redirect } from "next/navigation";

export default async function AnalyticsPage() {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/login");
    }

    if (!["manager", "admin"].includes(session.user.role)) {
        redirect("/");
    }

    return <AnalyticsClient user={session.user} />;
}
