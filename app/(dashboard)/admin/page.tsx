import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";
import { SkillManagementClient } from "@/components/admin/SkillManagementClient";

export default async function AdminPage() {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

    if (!["admin", "manager"].includes(session.user.role)) {
        redirect("/");
    }

    return <SkillManagementClient user={session.user} />;
}
