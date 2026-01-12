import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";
import { SkillsClient } from "@/components/skills/SkillsClient";

interface SkillsPageProps {
    searchParams: { [key: string]: string | string[] | undefined };
}

export default async function SkillsPage({ searchParams }: SkillsPageProps) {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

    const filter = typeof searchParams.filter === 'string' ? searchParams.filter : undefined;

    return <SkillsClient user={session.user} initialFilter={filter} />;
}
