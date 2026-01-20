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
import { SkillCatalog, UserSkill } from "@/types";

interface SkillRowProps {
    skill: SkillCatalog;
    userId: string;
    initialAssessment?: UserSkill;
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
                        proficiency: newAssessment.proficiency,
                        wantToLearn: newAssessment.want_to_learn,
                        hasCert: newAssessment.has_cert,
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
        // Create new assessment with updated proficiency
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
        <div className="group flex flex-col md:flex-row md:items-center justify-between p-3 bg-white rounded-lg border border-transparent hover:border-blue-100 hover:shadow-sm transition-all duration-200 gap-3">
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                    <h4 className="font-semibold text-gray-900 text-sm leading-tight">{skill.name}</h4>
                    {saving && <Loader2 className="w-3 h-3 text-blue-500 animate-spin" />}
                </div>
                {skill.description && (
                    <p className="text-gray-500 text-xs leading-snug line-clamp-1">{skill.description}</p>
                )}
            </div>

            <div className="flex flex-wrap items-center gap-4">
                {/* Actions Group */}
                <div className="flex items-center gap-3">
                    {/* Proficiency (Includes "None" icon) */}
                    <StarRating rating={assessment.proficiency} onRatingChange={updateProficiency} />
                </div>

                <div className="flex items-center gap-2">
                    {/* Want to Learn Button */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleWantToLearn(!assessment.want_to_learn)}
                        className={cn(
                            "h-7 px-3 rounded-lg flex items-center gap-1.5 font-semibold text-[10px] uppercase tracking-wide transition-all duration-200",
                            assessment.want_to_learn
                                ? "bg-blue-50 text-blue-600 hover:bg-blue-100"
                                : "bg-gray-50 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                        )}
                    >
                        <BookOpen className={cn("w-3 h-3", assessment.want_to_learn ? "fill-blue-600" : "text-gray-400")} />
                        Want to learn
                    </Button>

                    {/* Certified Button */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleHasCert(!assessment.has_cert)}
                        className={cn(
                            "h-7 px-3 rounded-lg flex items-center gap-1.5 font-semibold text-[10px] uppercase tracking-wide transition-all duration-200",
                            assessment.has_cert
                                ? "bg-teal-50 text-teal-600 hover:bg-teal-100"
                                : "bg-gray-50 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                        )}
                    >
                        <Award className={cn("w-3 h-3", assessment.has_cert ? "fill-teal-600" : "text-gray-400")} />
                        Certified
                    </Button>
                </div>
            </div>
        </div>
    );
}
