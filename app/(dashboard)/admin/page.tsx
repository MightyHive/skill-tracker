import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";
import { SkillManagementClient } from "@/components/admin/SkillManagementClient";

export default async function AdminPage() {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

    // Allow access if user is manager/admin OR if admin is impersonating
    const isAuthorized = ["admin", "manager"].includes(session.user.role) || (session as any).isAdminImpersonating;

    if (!isAuthorized) {
        redirect("/");
    }

    return <SkillManagementClient user={session.user} />;
}
