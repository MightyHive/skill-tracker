import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import { FindPeopleClient } from "@/components/people/FindPeopleClient";
import { redirect } from "next/navigation";

export default async function FindPeoplePage() {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/login");
    }

    return <FindPeopleClient user={session.user} />;
}
