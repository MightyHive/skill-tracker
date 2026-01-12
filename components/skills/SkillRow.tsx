"use client";

import { useEffect, useState, useCallback } from "react";
import { StarRating } from "./StarRating";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, Loader2, BookOpen, Award } from "lucide-react";
import { cn } from "@/lib/utils";
import { apiCall } from "@/lib/supabase";
import { toast } from "sonner";
import debounce from "lodash.debounce";
import { Button } from "@/components/ui/button";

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
        proficiency: initialAssessment?.proficiency ?? null,
        want_to_learn: !!initialAssessment?.want_to_learn,
        has_cert: !!initialAssessment?.has_cert
    });
    const [saving, setSaving] = useState(false);

    const saveAssessment = useCallback(
        debounce(async (newAssessment) => {
            setSaving(true);
            try {
                await apiCall(`/api/skills/user/${userId}`, {
                    method: "POST",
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

    const updateProficiency = async (rating: number) => {
        // Optimistic update
        setAssessment(prev => ({ ...prev, proficiency: rating }));
        saveAssessment({ ...assessment, proficiency: rating });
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
        <div className="group flex flex-col md:flex-row md:items-center justify-between p-6 bg-white rounded-2xl border border-transparent hover:border-blue-100 hover:shadow-sm transition-all duration-300 gap-6">
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1">
                    <h4 className="font-bold text-[#0F172A] text-lg leading-snug">{skill.name}</h4>
                    {saving && <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />}
                </div>
                {skill.description && (
                    <p className="text-[#64748B] text-[15px] leading-relaxed line-clamp-1">{skill.description}</p>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-6 lg:gap-8">
                {/* Actions Group */}
                <div className="flex items-center gap-5">
                    {/* Proficiency (Includes "None" icon) */}
                    <StarRating rating={assessment.proficiency} onRatingChange={updateProficiency} />
                </div>

                <div className="flex items-center gap-3">
                    {/* Want to Learn Button */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleWantToLearn(!assessment.want_to_learn)}
                        className={cn(
                            "h-10 px-4 rounded-xl flex items-center gap-2.5 font-bold text-xs uppercase tracking-wider transition-all duration-300",
                            assessment.want_to_learn
                                ? "bg-blue-50 text-blue-600 hover:bg-blue-100"
                                : "bg-[#F8FAFC] text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                        )}
                    >
                        <BookOpen className={cn("w-4 h-4", assessment.want_to_learn ? "fill-blue-600" : "text-[#94A3B8]")} />
                        Want to learn
                    </Button>

                    {/* Certified Button */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleHasCert(!assessment.has_cert)}
                        className={cn(
                            "h-10 px-4 rounded-xl flex items-center gap-2.5 font-bold text-xs uppercase tracking-wider transition-all duration-300",
                            assessment.has_cert
                                ? "bg-teal-50 text-teal-600 hover:bg-teal-100"
                                : "bg-[#F8FAFC] text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
                        )}
                    >
                        <Award className={cn("w-4 h-4", assessment.has_cert ? "fill-teal-600" : "text-[#94A3B8]")} />
                        Certified
                    </Button>
                </div>
            </div>
        </div>
    );
}
