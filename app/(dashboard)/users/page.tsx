import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";
import { UsersClient } from "@/components/users/UsersClient";

export default async function UsersPage() {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

    if (session.user.role !== "admin") {
        redirect("/");
    }

    return <UsersClient currentUser={session.user} />;
}
