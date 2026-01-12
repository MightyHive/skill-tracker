import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// Basic spinner component
export function Spinner({ className }: { className?: string }) {
    return (
        <div className={cn("flex items-center justify-center", className)}>
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        </div>
    );
}

// Page-level loading state
export function PageLoader() {
    return (
        <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        </div>
    );
}

// Card skeleton loader
export function CardSkeleton() {
    return (
        <div className="animate-pulse">
            <div className="bg-gray-200 h-48 rounded-lg"></div>
        </div>
    );
}

// Table skeleton loader
export function TableSkeleton({ rows = 5 }: { rows?: number }) {
    return (
        <div className="space-y-3 animate-pulse">
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="flex gap-4">
                    <div className="bg-gray-200 h-12 flex-1 rounded"></div>
                    <div className="bg-gray-200 h-12 w-24 rounded"></div>
                </div>
            ))}
        </div>
    );
}

// List skeleton loader
export function ListSkeleton({ items = 5 }: { items?: number }) {
    return (
        <div className="space-y-4 animate-pulse">
            {Array.from({ length: items }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                    <div className="bg-gray-200 h-12 w-12 rounded-full"></div>
                    <div className="flex-1 space-y-2">
                        <div className="bg-gray-200 h-4 w-3/4 rounded"></div>
                        <div className="bg-gray-200 h-3 w-1/2 rounded"></div>
                    </div>
                </div>
            ))}
        </div>
    );
}

// Profile skeleton
export function ProfileSkeleton() {
    return (
        <div className="animate-pulse space-y-8">
            <div className="flex items-center gap-6">
                <div className="bg-gray-200 w-24 h-24 rounded-full"></div>
                <div className="flex-1 space-y-3">
                    <div className="bg-gray-200 h-6 w-48 rounded"></div>
                    <div className="bg-gray-200 h-4 w-32 rounded"></div>
                </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="bg-gray-200 h-12 rounded"></div>
                ))}
            </div>
        </div>
    );
}

// Skills grid skeleton
export function SkillsGridSkeleton() {
    return (
        <div className="space-y-6 animate-pulse">
            {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="space-y-4">
                    <div className="bg-gray-200 h-8 w-48 rounded"></div>
                    <div className="space-y-3">
                        {Array.from({ length: 5 }).map((_, j) => (
                            <div key={j} className="bg-gray-200 h-16 w-full rounded-lg"></div>
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}
