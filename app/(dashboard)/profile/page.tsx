import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";
import { ProfileClient } from "@/components/profile/ProfileClient";

export default async function ProfilePage() {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

    return <ProfileClient user={session.user} />;
}
