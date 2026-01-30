"use client";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
    label: string;
    value: number | string;
    icon: React.ReactNode;
    selected?: boolean;
    onClick?: () => void;
    className?: string;
}

export function StatCard({ label, value, icon, selected, onClick, className }: StatCardProps) {
    return (
        <Card
            className={cn(
                "border-none shadow-sm rounded-2xl overflow-hidden cursor-default transition-all duration-300",
                onClick ? "cursor-pointer" : "",
                selected ? "ring-2 ring-blue-600 bg-blue-50/50" : "bg-white hover:bg-slate-50",
                className
            )}
            onClick={onClick}
        >
            <CardContent className="p-4 py-6">
                <div className="flex items-center gap-4">
                    <div className={cn(
                        "p-2.5 rounded-xl shrink-0 transition-colors",
                        selected ? "bg-blue-600/10" : "bg-slate-50"
                    )}>
                        {icon}
                    </div>
                    <div className="min-w-0">
                        <h3 className="text-xl font-black text-[#0F172A] leading-tight">{value}</h3>
                        <p className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider truncate">{label}</p>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
