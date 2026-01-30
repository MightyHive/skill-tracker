"use client";

import { useState, useEffect } from "react";
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from "recharts";
import {
    Award, TrendingUp, Loader2, Users, BookOpen, Shield, ChevronDown, ChevronRight, X, Mail
} from "lucide-react";
import { apiCall } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useViewMode } from "@/contexts/ViewModeContext";
import { SlackButton } from "@/components/ui/SlackButton";

interface AnalyticsClientProps {
    user: {
        id: string;
        role: string;
    };
}

interface Person {
    id: string;
    name: string;
    email: string;
    title?: string;
    slack_id?: string | null;
}

export function AnalyticsClient({ user }: AnalyticsClientProps) {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [drawerPeople, setDrawerPeople] = useState<Person[]>([]);
    const [drawerTitle, setDrawerTitle] = useState("");
    const { viewMode } = useViewMode();
    const [allPeople, setAllPeople] = useState(user.role === 'admin' && viewMode === 'admin');

    useEffect(() => {
        // Sync filter with view mode for Admins
        if (user.role === 'admin') {
            setAllPeople(viewMode === 'admin');
        }
    }, [viewMode, user.role]);

    useEffect(() => {
        loadAnalytics();
    }, [viewMode, allPeople]); // Reload when viewMode or allPeople changes

    const loadAnalytics = async () => {
        try {
            setLoading(true);
            const viewAsManager = user.role === "admin" && viewMode === "manager";
            const result = await apiCall(`/api/analytics/team?viewAsManager=${viewAsManager}&allPeople=${allPeople}`);
            setData(result);
            // Expand all categories by default
            if (result?.skillMatrix) {
                setExpandedCategories(new Set(result.skillMatrix.map((c: any) => c.category)));
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const toggleCategory = (category: string) => {
        setExpandedCategories(prev => {
            const newSet = new Set(prev);
            if (newSet.has(category)) {
                newSet.delete(category);
            } else {
                newSet.add(category);
            }
            return newSet;
        });
    };

    const openDrawer = (people: Person[], title: string) => {
        setDrawerPeople(people);
        setDrawerTitle(title);
        setDrawerOpen(true);
    };

    const getHeatmapColor = (count: number, maxCount: number) => {
        if (count === 0) return "bg-gray-50 text-gray-400";
        const ratio = count / maxCount;
        if (ratio > 0.7) return "bg-blue-600 text-white font-bold";
        if (ratio > 0.4) return "bg-blue-400 text-white font-semibold";
        if (ratio > 0.2) return "bg-blue-200 text-blue-900";
        return "bg-blue-50 text-blue-700";
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
        );
    }

    const allCounts = data?.skillMatrix?.flatMap((cat: any) =>
        cat.skills.flatMap((s: any) => [
            s.expert_count,
            s.advanced_count,
            s.intermediate_count,
            s.beginner_count,
            s.want_to_learn_count,
            s.certified_count
        ])
    ) || [];
    const maxCount = Math.max(...allCounts, 1);

    // Calculate total unique people across all scorecards
    const totalPeople = data?.scorecards?.experts?.peopleCount || 0;

    return (
        <>
            <div className="space-y-10 py-2">
                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="space-y-2">
                        <h1 className="text-4xl font-black text-[#0F172A] tracking-tight">Team Stats</h1>
                        <p className="text-lg text-[#64748B] font-medium leading-relaxed">Manager insights into team skills and proficiency</p>
                    </div>

                    {/* View Mode Toggle */}
                    <div className="flex items-center gap-3 bg-white px-4 py-3 rounded-xl border border-gray-200 shadow-sm">
                        <span className={`text-sm font-bold transition-colors ${!allPeople ? 'text-green-700' : 'text-gray-400'}`}>
                            My Team
                        </span>
                        <Switch
                            checked={allPeople}
                            onCheckedChange={setAllPeople}
                            className="data-[state=checked]:bg-blue-600 data-[state=unchecked]:bg-green-600"
                        />
                        <span className={`text-sm font-bold transition-colors ${allPeople ? 'text-blue-700' : 'text-gray-400'}`}>
                            All People
                        </span>
                    </div>

                    {/* Team Members / Total People Scorecard */}
                    <div className="flex items-center gap-4 bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-2xl shadow-lg min-w-[240px]">
                        <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                            <Users className="w-7 h-7 text-white" />
                        </div>
                        <div>
                            <p className="text-white/80 text-xs font-bold uppercase tracking-wider">
                                {allPeople ? 'Total People' : 'Team Members'}
                            </p>
                            <p className="text-4xl font-black text-white leading-none mt-1">{totalPeople}</p>
                        </div>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[
                        { key: "certified", label: "Certified Skills", icon: Shield, color: "orange" },
                        { key: "experts", label: "Expert Skills", icon: Award, color: "blue" },
                        { key: "advanced", label: "Advanced Skills", icon: TrendingUp, color: "teal" },
                        { key: "wantToLearn", label: "Want to Learn", icon: BookOpen, color: "purple" }
                    ].map(({ key, label, icon: Icon, color }) => {
                        const cardData = data?.scorecards?.[key];
                        const bgColor = {
                            orange: "bg-orange-50",
                            blue: "bg-blue-50",
                            teal: "bg-teal-50",
                            purple: "bg-purple-50"
                        }[color];
                        const textColor = {
                            orange: "text-orange-600",
                            blue: "text-blue-600",
                            teal: "text-teal-600",
                            purple: "text-purple-600"
                        }[color];
                        const barColor = {
                            orange: "#f97316",
                            blue: "#3b82f6",
                            teal: "#14b8a6",
                            purple: "#a855f7"
                        }[color];

                        return (
                            <div key={key} className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 group">
                                <div className="flex items-center gap-5 mb-4">
                                    <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 duration-300", bgColor)}>
                                        <Icon className={cn("w-7 h-7", textColor)} />
                                    </div>
                                    <div className="flex-1">
                                        <p className="text-sm font-bold text-[#64748B] uppercase tracking-wider">{label}</p>
                                        <div className="flex items-baseline gap-2 mt-1">
                                            <span className="text-3xl font-black text-[#0F172A]">{cardData?.count || 0}</span>
                                            <span className="text-sm font-medium text-[#64748B]">({cardData?.peopleCount || 0} people)</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Separator */}
                                <div className="border-t border-gray-100 my-4" />

                                {/* Top 10 Bar Chart */}
                                <div className="h-32">
                                    {cardData?.top10 && cardData.top10.length > 0 ? (
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={cardData.top10} layout="vertical" margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                                                <XAxis type="number" hide />
                                                <YAxis type="category" dataKey="skill" hide />
                                                <Tooltip
                                                    cursor={false}
                                                    contentStyle={{ fontSize: "11px", borderRadius: "6px", border: "none", boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)" }}
                                                />
                                                <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={8}>
                                                    {cardData.top10.map((entry: any, index: number) => (
                                                        <Cell key={`cell-${index}`} fill={barColor} opacity={1 - (index * 0.07)} />
                                                    ))}
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div className="h-full flex items-center justify-center text-xs text-gray-400">
                                            No data yet
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Skill Matrix Table */}
                <div className="space-y-6">
                    <div className="space-y-2">
                        <h2 className="text-2xl font-black text-[#0F172A]">Skills Matrix</h2>
                        <p className="text-[#64748B] font-medium">Detailed breakdown of team proficiency across all skills</p>
                    </div>

                    <div className="space-y-6">
                        {data?.skillMatrix?.map((category: any) => {
                            const isExpanded = expandedCategories.has(category.category);
                            return (
                                <div key={category.category} className="border-none bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
                                    {/* Category Header */}
                                    <button
                                        onClick={() => toggleCategory(category.category)}
                                        className="w-full flex items-center justify-between px-8 py-8 hover:no-underline group"
                                    >
                                        <div className="flex items-center gap-5">
                                            <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center text-blue-600 border border-gray-100 group-hover:bg-blue-50 group-hover:border-blue-100 transition-colors">
                                                {isExpanded ? (
                                                    <ChevronDown className="w-6 h-6" />
                                                ) : (
                                                    <ChevronRight className="w-6 h-6" />
                                                )}
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <h3 className="text-2xl font-black text-[#0F172A] leading-none">{category.category}</h3>
                                                <span className="bg-[#F1F5F9] text-[#64748B] text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider">
                                                    {category.skills.length} skills
                                                </span>
                                            </div>
                                        </div>
                                    </button>

                                    {/* Skills Table */}
                                    {isExpanded && (
                                        <div className="overflow-x-auto">
                                            <table className="w-full">
                                                <thead>
                                                    <tr className="border-b border-gray-200 bg-white">
                                                        <th className="text-left p-3 text-xs font-semibold text-gray-600 uppercase">Skill</th>
                                                        <th className="text-center p-3 text-xs font-semibold text-gray-600 uppercase">Want to Learn</th>
                                                        <th className="text-center p-3 text-xs font-semibold text-gray-600 uppercase">Beginner</th>
                                                        <th className="text-center p-3 text-xs font-semibold text-gray-600 uppercase">Intermediate</th>
                                                        <th className="text-center p-3 text-xs font-semibold text-gray-600 uppercase">Advanced</th>
                                                        <th className="text-center p-3 text-xs font-semibold text-gray-600 uppercase">Expert</th>
                                                        <th className="text-center p-3 text-xs font-semibold text-gray-600 uppercase">Certified</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {category.skills.map((skill: any) => (
                                                        <tr key={skill.skillId} className="border-b border-gray-100 hover:bg-gray-50">
                                                            <td className="p-3 font-medium text-sm text-gray-900">{skill.name}</td>
                                                            <td className="p-3 text-center">
                                                                <button
                                                                    onClick={() => skill.users.wantToLearn.length > 0 && openDrawer(skill.users.wantToLearn, `${skill.name} - Want to Learn`)}
                                                                    disabled={skill.want_to_learn_count === 0}
                                                                    className={cn(
                                                                        "px-3 py-1 rounded-md text-sm font-semibold transition-all",
                                                                        getHeatmapColor(skill.want_to_learn_count, maxCount),
                                                                        skill.want_to_learn_count > 0 && "cursor-pointer hover:ring-2 hover:ring-blue-400"
                                                                    )}
                                                                >
                                                                    {skill.want_to_learn_count}
                                                                </button>
                                                            </td>
                                                            <td className="p-3 text-center">
                                                                <button
                                                                    onClick={() => skill.users.beginner.length > 0 && openDrawer(skill.users.beginner, `${skill.name} - Beginner`)}
                                                                    disabled={skill.beginner_count === 0}
                                                                    className={cn(
                                                                        "px-3 py-1 rounded-md text-sm font-semibold transition-all",
                                                                        getHeatmapColor(skill.beginner_count, maxCount),
                                                                        skill.beginner_count > 0 && "cursor-pointer hover:ring-2 hover:ring-blue-400"
                                                                    )}
                                                                >
                                                                    {skill.beginner_count}
                                                                </button>
                                                            </td>
                                                            <td className="p-3 text-center">
                                                                <button
                                                                    onClick={() => skill.users.intermediate.length > 0 && openDrawer(skill.users.intermediate, `${skill.name} - Intermediate`)}
                                                                    disabled={skill.intermediate_count === 0}
                                                                    className={cn(
                                                                        "px-3 py-1 rounded-md text-sm font-semibold transition-all",
                                                                        getHeatmapColor(skill.intermediate_count, maxCount),
                                                                        skill.intermediate_count > 0 && "cursor-pointer hover:ring-2 hover:ring-blue-400"
                                                                    )}
                                                                >
                                                                    {skill.intermediate_count}
                                                                </button>
                                                            </td>
                                                            <td className="p-3 text-center">
                                                                <button
                                                                    onClick={() => skill.users.advanced.length > 0 && openDrawer(skill.users.advanced, `${skill.name} - Advanced`)}
                                                                    disabled={skill.advanced_count === 0}
                                                                    className={cn(
                                                                        "px-3 py-1 rounded-md text-sm font-semibold transition-all",
                                                                        getHeatmapColor(skill.advanced_count, maxCount),
                                                                        skill.advanced_count > 0 && "cursor-pointer hover:ring-2 hover:ring-blue-400"
                                                                    )}
                                                                >
                                                                    {skill.advanced_count}
                                                                </button>
                                                            </td>
                                                            <td className="p-3 text-center">
                                                                <button
                                                                    onClick={() => skill.users.expert.length > 0 && openDrawer(skill.users.expert, `${skill.name} - Experts`)}
                                                                    disabled={skill.expert_count === 0}
                                                                    className={cn(
                                                                        "px-3 py-1 rounded-md text-sm font-semibold transition-all",
                                                                        getHeatmapColor(skill.expert_count, maxCount),
                                                                        skill.expert_count > 0 && "cursor-pointer hover:ring-2 hover:ring-blue-400"
                                                                    )}
                                                                >
                                                                    {skill.expert_count}
                                                                </button>
                                                            </td>
                                                            <td className="p-3 text-center">
                                                                <button
                                                                    onClick={() => skill.users.certified.length > 0 && openDrawer(skill.users.certified, `${skill.name} - Certified`)}
                                                                    disabled={skill.certified_count === 0}
                                                                    className={cn(
                                                                        "px-3 py-1 rounded-md text-sm font-semibold transition-all",
                                                                        getHeatmapColor(skill.certified_count, maxCount),
                                                                        skill.certified_count > 0 && "cursor-pointer hover:ring-2 hover:ring-blue-400"
                                                                    )}
                                                                >
                                                                    {skill.certified_count}
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* People Repository Drawer */}
            {drawerOpen && (
                <div className="fixed inset-0 z-50 pointer-events-none">
                    <div
                        className="absolute inset-0 bg-black/20 pointer-events-auto"
                        onClick={() => setDrawerOpen(false)}
                    />
                    <div className="absolute top-0 right-0 h-full w-96 bg-white shadow-2xl pointer-events-auto flex flex-col">
                        {/* Header */}
                        <div className="flex items-center justify-between p-6 border-b border-gray-200">
                            <div>
                                <h2 className="text-lg font-bold text-gray-900">{drawerTitle}</h2>
                                <p className="text-sm text-gray-500">{drawerPeople.length} people</p>
                            </div>
                            <button
                                onClick={() => setDrawerOpen(false)}
                                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            >
                                <X className="w-5 h-5 text-gray-600" />
                            </button>
                        </div>

                        {/* People List */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-3">
                            {drawerPeople.map((person) => (
                                <div key={person.id} className="border border-gray-200 shadow-none hover:shadow-md transition-all rounded-xl bg-white p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-semibold text-sm text-gray-900 truncate">{person.name}</h4>
                                            <p className="text-xs text-gray-500 truncate">{person.title || 'Team Member'}</p>
                                            <div className="flex items-center gap-1.5 mt-2 text-gray-600">
                                                <Mail className="w-3 h-3" />
                                                <span className="text-xs truncate">{person.email}</span>
                                            </div>
                                        </div>
                                        <SlackButton
                                            email={person.email}
                                            slackId={person.slack_id}
                                            name={person.name}
                                            size="icon"
                                            showLabel={false}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )
            }
        </>
    );
}
