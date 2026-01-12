import { redirect } from "next/navigation";

export const dynamic = 'force-dynamic';

export default async function HomePage() {
    // Redirect to profile page (merged with home)
    redirect("/profile");
}
