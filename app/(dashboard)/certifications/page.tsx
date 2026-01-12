import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";
import { CertificationsClient } from "@/components/certifications/CertificationsClient";

export default async function CertificationsPage() {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

    return <CertificationsClient user={session.user} />;
}
