import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";
import { SkillManagementClient } from "@/components/admin/SkillManagementClient";

export default async function AdminPage() {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

    if (session.user.role !== "admin") {
        redirect("/");
    }

    return <SkillManagementClient user={session.user} />;
}
