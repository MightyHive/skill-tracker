import { getServerSession } from "next/auth";
import { authOptions } from "../api/auth/[...nextauth]/route";
import { HomeClient } from "@/components/home/HomeClient";

export default async function HomePage() {
    const session = await getServerSession(authOptions);

    return <HomeClient user={session!.user} />;
}
