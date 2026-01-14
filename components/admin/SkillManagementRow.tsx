"use client";

import { SkillCatalog, SkillUsageStats } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, Pause, Play, AlertTriangle, Users, TrendingUp } from "lucide-react";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

interface SkillManagementRowProps {
    skill: SkillCatalog;
    usageStats: SkillUsageStats | null;
    onEdit: (skill: SkillCatalog) => void;
    onToggleActive: (skillId: string, isActive: boolean) => void;
    onDelete: (skill: SkillCatalog) => void;
}

export function SkillManagementRow({
    skill,
    usageStats,
    onEdit,
    onToggleActive,
    onDelete,
}: SkillManagementRowProps) {
    const isUnused = !usageStats || (usageStats.usersWithExperience === 0 && usageStats.usersWantingToLearn === 0);
    const isActive = skill.is_active !== false;

    return (
        <div
            className={`bg-white rounded-2xl p-5 border-2 transition-all ${isUnused
                    ? "border-red-200 bg-red-50/30"
                    : "border-gray-100 hover:border-blue-200 hover:shadow-md"
                } ${!isActive ? "opacity-60" : ""}`}
        >
            <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-bold text-gray-900 truncate">
                            {skill.name}
                        </h3>

                        {!isActive && (
                            <Badge variant="secondary" className="bg-gray-200 text-gray-600">
                                Paused
                            </Badge>
                        )}

                        {isUnused && (
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger>
                                        <AlertTriangle className="w-5 h-5 text-red-500" />
                                    </TooltipTrigger>
                                    <TooltipContent className="bg-red-600">
                                        <p className="text-sm font-medium">No engagement</p>
                                        <p className="text-xs">No users have experience or interest in this skill</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        )}
                    </div>

                    {skill.description && (
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                            {skill.description}
                        </p>
                    )}

                    <div className="flex items-center gap-4 text-xs">
                        <div className="flex items-center gap-1.5 text-gray-600">
                            <Users className="w-4 h-4" />
                            <span className="font-medium">
                                {usageStats?.usersWithExperience || 0} users
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-gray-600">
                            <TrendingUp className="w-4 h-4" />
                            <span className="font-medium">
                                {usageStats?.usersWantingToLearn || 0} learning
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onEdit(skill)}
                                    className="h-9 w-9 p-0"
                                >
                                    <Edit className="w-4 h-4" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>Edit skill</TooltipContent>
                        </Tooltip>
                    </TooltipProvider>

                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onToggleActive(skill.id, !isActive)}
                                    className="h-9 w-9 p-0"
                                >
                                    {isActive ? (
                                        <Pause className="w-4 h-4" />
                                    ) : (
                                        <Play className="w-4 h-4" />
                                    )}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                {isActive ? "Pause skill" : "Activate skill"}
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>

                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onDelete(skill)}
                                    className="h-9 w-9 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent className="bg-red-600">Delete skill</TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                </div>
            </div>
        </div>
    );
}
