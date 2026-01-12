import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";
import { AdminClient } from "@/components/admin/AdminClient";

export default async function AdminPage() {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

    if (session.user.role !== "admin") {
        redirect("/");
    }

    return <AdminClient user={session.user} />;
}
