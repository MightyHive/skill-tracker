import { getServerSession } from "next-auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import { CertificationsClient } from "@/components/certifications/CertificationsClient";
import { redirect } from "next/navigation";

export default async function CertificationsPage() {
    const session = await getServerSession(authOptions);

    if (!session) {
        redirect("/login");
    }

    return <CertificationsClient user={session.user} />;
}
