import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { AdminClient } from "@/components/admin/AdminClient";
import { redirect } from "next/navigation";

export default async function AdminPage() {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/login");
    }

    if (session.user.role !== "admin") {
        redirect("/");
    }

    return <AdminClient user={session.user} />;
}
