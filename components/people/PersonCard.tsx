"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Mail, Globe } from "lucide-react";
import { SlackButton } from "@/components/ui/SlackButton";
import { cn } from "@/lib/utils";
import { Person } from "@/types";

interface PersonCardProps {
    person: Person;
    idxToBg: (code: number) => string;
}

export function PersonCard({ person, idxToBg }: PersonCardProps) {
    return (
        <Card className="border border-[#F1F5F9] shadow-none rounded-[1.5rem] overflow-hidden bg-white hover:shadow-lg hover:border-blue-100 transition-all duration-500 group relative">
            <CardContent className="p-5">
                <div className="flex items-start gap-4 mb-4">
                    <div className={cn(
                        "w-10 h-10 rounded-lg flex items-center justify-center text-base font-black shadow-lg shadow-black/5 shrink-0 transition-transform group-hover:scale-105",
                        idxToBg(person.id.charCodeAt(0))
                    )}>
                        {person.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start">
                            <h4 className="text-base font-black text-[#0F172A] leading-tight mb-0.5 group-hover:text-blue-600 transition-colors truncate">{person.name}</h4>
                        </div>
                        <div className="flex items-center gap-2">
                            <p className="text-[11px] font-bold text-[#64748B] truncate leading-none">{person.title || "Talent Architect"}</p>
                            <span className="w-1 h-1 rounded-full bg-[#CBD5E1]" />
                            <div className="inline-flex items-center gap-1 text-blue-600">
                                <Globe className="w-3 h-3" />
                                <span className="text-[9px] font-black uppercase tracking-widest">{person.region || "GLOBAL"}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="pt-4 border-t border-[#F1F5F9]">
                    <div className="flex items-center gap-2 text-[#64748B] mb-4">
                        <Mail className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-medium truncate">{person.email}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <SlackButton
                            email={person.email}
                            slackId={person.slack_id}
                            name={person.name}
                        />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
