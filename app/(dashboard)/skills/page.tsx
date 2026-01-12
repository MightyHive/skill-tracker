import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";
import { SkillsClient } from "@/components/skills/SkillsClient";

export default async function SkillsPage() {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

}
