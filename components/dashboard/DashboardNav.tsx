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
    isAdminImpersonating?: boolean;
};

export function DashboardNav({ user, isImpersonating, isAdminImpersonating }: DashboardNavProps) {
    const pathname = usePathname();
    const router = useRouter();
    const { viewMode, toggleViewMode } = useViewMode();

    const userRole = user.role?.toLowerCase();

    // Determine if the ACTUAL user (not impersonated) is an admin
    // When impersonating, isAdminImpersonating tells us the real user is admin
    // When NOT impersonating, check if userRole is admin
    const actualUserIsAdmin = isAdminImpersonating || (!isImpersonating && userRole === "admin");

    // For navigation purposes, use the impersonated user's role
    const impersonatedUserIsManager = userRole === "manager";
    const impersonatedUserIsAdmin = userRole === "admin";

    // Show manager/admin pages only if the impersonated user is actually a manager or admin


    // View mode toggle only available to actual admins when NOT impersonating
    const isManagerView = actualUserIsAdmin && !isImpersonating && viewMode === "manager";

    // Users page only visible to actual admins (not when impersonating) and not in manager view
    const showUsersPage = actualUserIsAdmin && !isImpersonating && !isManagerView;

    // Fix: Ensure Manager pages (Cockpit/Reports) are explicitly visible if:
    // 1. The user is a Manager role
    // 2. The user is an Admin role (regardless of view mode, they can access it)
    // 3. The user has is_manager flag (even if role is something else)
    const showManagerPages = impersonatedUserIsManager || impersonatedUserIsAdmin || (user as any).is_manager;
    type NavItem = {
        id: string;
        label: string;
        icon: React.ComponentType<{ className?: string }>;
        special?: boolean;
    };

    // Organize navigation into groups
    const navigationGroups: { items: NavItem[] }[] = [
        // Group 1: Personal
        {
            items: [
                { id: "/profile", label: "Profile", icon: UserCircle2 },
                { id: "/skills", label: "Skills", icon: Award },
                { id: "/certifications", label: "Certifications", icon: Shield },
            ]
        },
        // Group 2: Find People (special highlight)
        {
            items: [
                { id: "/find-people", label: "Find People", icon: Users, special: true },
            ]
        },
        // Group 3: Manager pages
        ...(showManagerPages ? [{
            items: [
                { id: "/cockpit", label: "Team Compliance", icon: Gauge },
                { id: "/analytics", label: "Team Stats", icon: BarChart3 },
            ]
        }] : []),
        // Group 4: Admin pages
        ...(showManagerPages ? [{
            items: [
                { id: "/admin", label: "Skill Management", icon: Settings },
                ...(showUsersPage ? [{ id: "/users", label: "Users", icon: Users }] : []),
            ]
        }] : []),
    ];

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        router.push("/login");
        router.refresh();
    };



    return (
        <>
            <div className="relative z-40">
                {/* Top Navigation */}
                <header className="bg-white shadow-sm border-b border-gray-200 relative z-30">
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
                                            {(user as any).is_manager && user.role !== 'manager' && " | manager"}
                                        </p>
                                    </div>

                                    {/* Admin/Manager Toggle */}
                                    {actualUserIsAdmin && (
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

                {/* Navigation Tabs with Groups */}
                <div className="bg-white border-b border-gray-200">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <nav className="flex items-center gap-2 overflow-x-auto">
                            {navigationGroups.map((group, groupIndex) => (
                                <div key={groupIndex} className="flex items-center">
                                    {group.items.map((item) => {
                                        const Icon = item.icon;
                                        const isActive = pathname === item.id;
                                        const isSpecial = item.special;

                                        if (isSpecial) {
                                            // Special shiny "Find People" button
                                            return (
                                                <Link
                                                    key={item.id}
                                                    href={item.id}
                                                    className={`relative inline-flex items-center gap-2 py-2.5 px-5 my-2 rounded-xl font-bold text-sm whitespace-nowrap transition-all ${isActive
                                                        ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md shadow-blue-500/30 scale-105"
                                                        : "bg-gradient-to-r from-blue-500 to-purple-500 text-white hover:shadow-md hover:shadow-blue-500/30 hover:scale-105"
                                                        }`}
                                                >
                                                    {/* Shine effect - pointer-events-none to prevent click interference */}
                                                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer pointer-events-none"></div>
                                                    <Icon className="w-5 h-5 relative z-10" />
                                                    <span className="relative z-10">{item.label}</span>
                                                </Link>
                                            );
                                        }

                                        // Regular navigation items
                                        return (
                                            <Link
                                                key={item.id}
                                                href={item.id}
                                                className={`flex items-center space-x-2 py-4 px-3 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${isActive
                                                    ? "border-blue-600 text-blue-600"
                                                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                                    }`}
                                            >
                                                <Icon className="w-5 h-5" />
                                                <span>{item.label}</span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            ))}
                        </nav>
                    </div>
                </div>

                {/* Add shimmer animation */}
                <style jsx>{`
                    @keyframes shimmer {
                        0% { transform: translateX(-100%); }
                        100% { transform: translateX(100%); }
                    }
                    .animate-shimmer {
                        animation: shimmer 3s infinite;
                    }
                `}</style>
            </div>
        </>
    );
}
