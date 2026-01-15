import { Loader2 } from "lucide-react";

export default function Loading() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
            <div className="text-center">
                <Loader2 className="w-12 h-12 text-[#2563EB] animate-spin mx-auto mb-4" />
                <p className="text-sm font-bold text-[#64748B] uppercase tracking-widest">Loading...</p>
            </div>
        </div>
    );
}
