"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
    Award, BarChart3, Settings, LogOut,
    UserCircle2, Shield, Users, Gauge, ToggleLeft, ToggleRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useViewMode } from "@/contexts/ViewModeContext";

type DashboardNavProps = {
    user: {
        name: string;
        email: string;
        role: string;
    };
    isImpersonating?: boolean;
};

export function DashboardNav({ user, isImpersonating }: DashboardNavProps) {
    const pathname = usePathname();
    const router = useRouter();
    const { viewMode, toggleViewMode } = useViewMode();

    const userRole = user.role?.toLowerCase();
    const isAdmin = userRole === "admin";
    const isManagerView = isAdmin && viewMode === "manager";
    const isManagerOrAdmin = ["manager", "admin"].includes(userRole) || isImpersonating;

    const navigation = [
        { id: "/profile", label: "Profile", icon: UserCircle2 },
        { id: "/skills", label: "Skills", icon: Award },
        { id: "/certifications", label: "Certifications", icon: Shield },
        // Manager and Admin pages
        ...(isManagerOrAdmin
            ? [
                { id: "/analytics", label: "Analytics", icon: BarChart3 },
                { id: "/cockpit", label: "Cockpit", icon: Gauge },
                { id: "/admin", label: "Skill Management", icon: Settings }
            ]
            : []),
        { id: "/find-people", label: "Find People", icon: Users },
        // Only show Users page when in admin view mode
        ...(isAdmin && !isManagerView
            ? [
                { id: "/users", label: "Users", icon: Users }
            ]
            : []),
    ];

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        router.push("/login");
        router.refresh();
    };



    return (
        <>
            {/* Top Navigation */}
            <header className="bg-white shadow-sm border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-16">
                        <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                                <UserCircle2 className="w-6 h-6 text-white" />
                            </div>
                            <div className="flex items-center gap-3">
                                <div>
                                    <h1 className="text-xl font-bold text-gray-900">Skills Tracker</h1>
                                    <p className="text-xs text-gray-500">
                                        {user.name} • {user.role.replace("_", " ")}
                                    </p>
                                </div>

                                {/* Admin/Manager Toggle */}
                                {isAdmin && (
                                    <div className="flex items-center gap-2 ml-4 px-3 py-1.5 bg-gray-50 rounded-lg border border-gray-200">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={toggleViewMode}
                                            className="h-7 px-2 text-xs font-medium"
                                        >
                                            {viewMode === "admin" ? (
                                                <>
                                                    <Shield className="w-3.5 h-3.5 mr-1.5" />
                                                    Admin View
                                                </>
                                            ) : (
                                                <>
                                                    <Users className="w-3.5 h-3.5 mr-1.5" />
                                                    Manager View
                                                </>
                                            )}
                                        </Button>
                                        {viewMode === "admin" ? (
                                            <ToggleRight className="w-5 h-5 text-blue-600" />
                                        ) : (
                                            <ToggleLeft className="w-5 h-5 text-gray-400" />
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center space-x-4">
                            <Button variant="ghost" size="sm" onClick={handleSignOut}>
                                <LogOut className="w-4 h-4 mr-2" />
                                Sign Out
                            </Button>
                        </div>
                    </div>
                </div>
            </header>

            {/* Navigation Tabs */}
            <div className="bg-white border-b border-gray-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <nav className="flex space-x-8 overflow-x-auto">
                        {navigation.map((item) => {
                            const Icon = item.icon;
                            const isActive = pathname === item.id;

                            return (
                                <Link
                                    key={item.id}
                                    href={item.id}
                                    className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${isActive
                                        ? "border-blue-600 text-blue-600"
                                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                        }`}
                                >
                                    <Icon className="w-5 h-5" />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>
            </div>
        </>
    );
}
