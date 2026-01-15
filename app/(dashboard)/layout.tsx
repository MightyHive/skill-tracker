import { redirect } from "next/navigation";
import { getUserSession } from "@/lib/supabase-server";
import { DashboardNav } from "@/components/dashboard/DashboardNav";
import { ViewModeProvider } from "@/contexts/ViewModeContext";
import { ImpersonationBanner } from "@/components/admin/ImpersonationBanner";

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const session = await getUserSession();

    if (!session) {
        redirect("/login");
    }

    return (
        <ViewModeProvider>
            <div className="min-h-screen bg-gray-50">
                {/* Impersonation Banner */}
                {session.isImpersonating && (
                    <ImpersonationBanner
                        impersonatedUser={{
                            name: session.user.name,
                            email: session.user.email,
                        }}
                    />
                )}

                <DashboardNav
                    user={session.user}
                    isImpersonating={session.isImpersonating}
                    isAdminImpersonating={(session as any).isAdminImpersonating}
                />
                <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {children}
                </main>
            </div>
        </ViewModeProvider>
    );
}
