import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";
import { FindPeopleClient } from "@/components/people/FindPeopleClient";

export default async function FindPeoplePage() {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

    return <FindPeopleClient user={session.user} />;
}
