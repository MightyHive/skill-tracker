"use client";

import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { toast } from "sonner";

interface ImpersonationBannerProps {
    impersonatedUser: {
        name: string;
        email: string;
    };
    onExit?: () => void;
}

export function ImpersonationBanner({ impersonatedUser, onExit }: ImpersonationBannerProps) {
    const [isExiting, setIsExiting] = useState(false);

    const handleExit = async () => {
        setIsExiting(true);
        try {
            const response = await fetch("/api/admin/impersonate/exit", {
                method: "POST",
            });

            if (!response.ok) throw new Error("Failed to exit impersonation");

            toast.success("Exited impersonation mode");
            if (onExit) onExit();

            // Reload the page to refresh session
            window.location.href = "/";
        } catch (error) {
            toast.error("Failed to exit impersonation");
            console.error(error);
            setIsExiting(false);
        }
    };

    return (
        <div className="relative w-full bg-gradient-to-r from-amber-400 to-orange-500 border-b-4 border-orange-600 shadow-lg z-50">
            <div className="container mx-auto px-6 py-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center w-12 h-12 bg-white/20 rounded-xl backdrop-blur-sm">
                            <AlertTriangle className="w-7 h-7 text-white" />
                        </div>
                        <div>
                            <p className="text-white font-black text-lg leading-tight">
                                ⚠️ Impersonation Mode Active
                            </p>
                            <p className="text-orange-900 font-bold text-sm mt-0.5">
                                Viewing as <span className="text-white">{impersonatedUser.name}</span> ({impersonatedUser.email})
                            </p>
                        </div>
                    </div>
                    <Button
                        onClick={handleExit}
                        disabled={isExiting}
                        variant="secondary"
                        className="bg-white hover:bg-gray-100 text-orange-600 font-bold h-12 px-6 shadow-lg rounded-xl transition-all active:scale-95"
                    >
                        <X className="w-5 h-5 mr-2" />
                        {isExiting ? "Exiting..." : "Exit Impersonation"}
                    </Button>
                </div>
            </div>
        </div>
    );
}
