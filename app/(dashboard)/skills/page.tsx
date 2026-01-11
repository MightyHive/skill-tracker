import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import { SkillsClient } from "@/components/skills/SkillsClient";
import { redirect } from "next/navigation";

export default async function SkillsPage({
    searchParams,
}: {
    searchParams: { filter?: string };
}) {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/login");
    }

    return <SkillsClient user={session.user} initialFilter={searchParams.filter} />;
}
