"use client";

import { useEffect, useState, useCallback } from "react";
import { StarRating } from "./StarRating";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiCall } from "@/lib/supabase";
import { toast } from "sonner";
import debounce from "lodash.debounce";

interface SkillRowProps {
    skill: {
        id: string;
        name: string;
        category: string;
        description?: string;
    };
    userId: string;
    initialAssessment?: {
        proficiency: number;
        want_to_learn: boolean;
        has_cert: boolean;
    };
}

export function SkillRow({ skill, userId, initialAssessment }: SkillRowProps) {
    const [assessment, setAssessment] = useState({
        proficiency: initialAssessment?.proficiency || 0,
        want_to_learn: initialAssessment?.want_to_learn || false,
        has_cert: initialAssessment?.has_cert || false,
    });
    const [saving, setSaving] = useState(false);

    const saveAssessment = useCallback(
        debounce(async (newAssessment) => {
            setSaving(true);
            try {
                await fetch(`/api/skills/user/${userId}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        skillId: skill.id,
                        ...newAssessment,
                    }),
                });
            } catch (error) {
                toast.error(`Failed to save ${skill.name}`);
            } finally {
                setSaving(false);
            }
        }, 1000),
        [skill.id, userId]
    );

    const updateProficiency = (rating: number) => {
        const newAssessment = { ...assessment, proficiency: rating };
        setAssessment(newAssessment);
        saveAssessment(newAssessment);
    };

    const toggleWantToLearn = (checked: boolean) => {
        const newAssessment = { ...assessment, want_to_learn: checked };
        setAssessment(newAssessment);
        saveAssessment(newAssessment);
    };

    const toggleHasCert = (checked: boolean) => {
        const newAssessment = { ...assessment, has_cert: checked };
        setAssessment(newAssessment);
        saveAssessment(newAssessment);
    };

    return (
        <div className="flex items-center justify-between p-4 bg-white border border-gray-100 rounded-lg hover:border-blue-200 transition-colors shadow-sm">
            <div className="flex-1 min-w-0 pr-4">
                <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-semibold text-gray-900 truncate">{skill.name}</h4>
                    <Badge variant="secondary" className="text-[10px] uppercase font-bold tracking-wider">
                        {skill.category}
                    </Badge>
                    {saving && <Loader2 className="w-3 h-3 text-blue-500 animate-spin" />}
                </div>
                {skill.description && (
                    <p className="text-xs text-gray-500 line-clamp-1">{skill.description}</p>
                )}
            </div>

            <div className="flex items-center gap-8">
                {/* Proficiency */}
                <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">Proficiency</span>
                    <StarRating rating={assessment.proficiency} onRatingChange={updateProficiency} />
                </div>

                {/* Want to Learn */}
                <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">Want to Learn</span>
                    <Switch
                        checked={assessment.want_to_learn}
                        onCheckedChange={toggleWantToLearn}
                    />
                </div>

                {/* Has Certification */}
                <div className="flex flex-col items-center gap-1 min-w-[100px]">
                    <span className="text-[10px] font-bold text-gray-400 uppercase">Certified</span>
                    <div className="flex items-center gap-2">
                        <Switch
                            checked={assessment.has_cert}
                            onCheckedChange={toggleHasCert}
                        />
                        {assessment.has_cert && (
                            <ShieldCheck className="w-5 h-5 text-teal-500" />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
