"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
    Home, User, Award, BarChart3, Settings, LogOut,
    UserCircle2, Shield, Users, Gauge
} from "lucide-react";
import { Button } from "@/components/ui/button";

type DashboardNavProps = {
    user: {
        name: string;
        email: string;
        role: string;
    };
};

export function DashboardNav({ user }: DashboardNavProps) {
    const pathname = usePathname();
    const router = useRouter();

    const navigation = [
        { id: "/", label: "Home", icon: Home },
        { id: "/profile", label: "Profile", icon: User },
        { id: "/skills", label: "Skills", icon: Award },
        { id: "/certifications", label: "Certifications", icon: Shield },
        ...(["manager", "admin"].includes(user.role)
            ? [
                { id: "/analytics", label: "Analytics", icon: BarChart3 },
                { id: "/cockpit", label: "Cockpit", icon: Gauge }
            ]
            : []
        ),
        { id: "/find-people", label: "Find People", icon: Users },
        ...(user.role === "admin"
            ? [
                { id: "/users", label: "Users", icon: Users },
                { id: "/admin", label: "Admin", icon: Settings }
            ]
            : []
        ),
    ];

    const handleSignOut = async () => {
        await supabase.auth.signOut();
        router.push("/login"); // Client-side redirect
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
                            <div>
                                <h1 className="text-xl font-bold text-gray-900">Skills Tracker</h1>
                                <p className="text-xs text-gray-500">
                                    {user.name} • {user.role.replace("_", " ")}
                                </p>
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
