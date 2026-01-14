"use client";

import { useState, useEffect } from "react";
import {
    Card, CardContent, CardHeader, CardTitle
} from "@/components/ui/card";
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from "recharts";
import {
    Award, TrendingUp, Loader2, Users, BookOpen, Shield, ChevronDown, ChevronRight, X, Mail
} from "lucide-react";
import { apiCall } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useViewMode } from "@/contexts/ViewModeContext";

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
}

export function AnalyticsClient({ user }: AnalyticsClientProps) {
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [drawerPeople, setDrawerPeople] = useState<Person[]>([]);
    const [drawerTitle, setDrawerTitle] = useState("");
    const { viewMode } = useViewMode();

    useEffect(() => {
        loadAnalytics();
    }, [viewMode]); // Reload when viewMode changes

    const loadAnalytics = async () => {
        try {
            setLoading(true);
            const viewAsManager = user.role === "admin" && viewMode === "manager";
            const result = await apiCall(`/api/analytics/team?viewAsManager=${viewAsManager}`);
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
        cat.skills.flatMap((s: any) => [s.expert_count, s.advanced_count, s.want_to_learn_count, s.certified_count])
    ) || [];
    const maxCount = Math.max(...allCounts, 1);

    return (
        <>
            <div className="space-y-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Team Analytics</h1>
                    <p className="text-gray-500">Manager insights into team skills and proficiency.</p>
                </div>

                {/* Four Scorecards with Top 10 Bar Charts */}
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
                            <Card key={key} className="border-none shadow-sm">
                                <CardContent className="p-5">
                                    <div className="flex items-center gap-3 mb-4">
                                        <div className={cn("p-2 rounded-lg", bgColor)}>
                                            <Icon className={cn("w-5 h-5", textColor)} />
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</p>
                                            <div className="flex items-baseline gap-2">
                                                <span className="text-2xl font-black text-gray-900">{cardData?.count || 0}</span>
                                                <span className="text-sm font-medium text-gray-500">({cardData?.peopleCount || 0} people)</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Separator */}
                                    <div className="border-t border-gray-100 my-3" />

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
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                {/* Skill Matrix Table */}
                <Card className="border-none shadow-sm">
                    <CardHeader>
                        <CardTitle>Skills Matrix</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {data?.skillMatrix?.map((category: any) => {
                                const isExpanded = expandedCategories.has(category.category);
                                return (
                                    <div key={category.category} className="border border-gray-200 rounded-lg overflow-hidden">
                                        {/* Category Header */}
                                        <button
                                            onClick={() => toggleCategory(category.category)}
                                            className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                {isExpanded ? (
                                                    <ChevronDown className="w-5 h-5 text-gray-600" />
                                                ) : (
                                                    <ChevronRight className="w-5 h-5 text-gray-600" />
                                                )}
                                                <h3 className="text-lg font-bold text-gray-900">{category.category}</h3>
                                                <span className="text-sm text-gray-500">({category.skills.length} skills)</span>
                                            </div>
                                        </button>

                                        {/* Skills Table */}
                                        {isExpanded && (
                                            <div className="overflow-x-auto">
                                                <table className="w-full">
                                                    <thead>
                                                        <tr className="border-b border-gray-200 bg-white">
                                                            <th className="text-left p-3 text-xs font-semibold text-gray-600 uppercase">Skill</th>
                                                            <th className="text-center p-3 text-xs font-semibold text-gray-600 uppercase">Expert</th>
                                                            <th className="text-center p-3 text-xs font-semibold text-gray-600 uppercase">Advanced</th>
                                                            <th className="text-center p-3 text-xs font-semibold text-gray-600 uppercase">Want to Learn</th>
                                                            <th className="text-center p-3 text-xs font-semibold text-gray-600 uppercase">Certified</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {category.skills.map((skill: any) => (
                                                            <tr key={skill.skillId} className="border-b border-gray-100 hover:bg-gray-50">
                                                                <td className="p-3 font-medium text-sm text-gray-900">{skill.name}</td>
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
                    </CardContent>
                </Card>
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
                                <Card key={person.id} className="border border-gray-200 shadow-none hover:shadow-md transition-all">
                                    <CardContent className="p-4">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-semibold text-sm text-gray-900 truncate">{person.name}</h4>
                                                <p className="text-xs text-gray-500 truncate">{person.title || 'Team Member'}</p>
                                                <div className="flex items-center gap-1.5 mt-2 text-gray-600">
                                                    <Mail className="w-3 h-3" />
                                                    <span className="text-xs truncate">{person.email}</span>
                                                </div>
                                            </div>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="shrink-0 h-8 w-8 p-0"
                                                onClick={() => window.open(`https://slack.com/app_redirect?channel=${person.email}`, '_blank')}
                                            >
                                                <svg className="w-4 h-4" viewBox="0 0 122.8 122.8" role="img">
                                                    <path d="M25.8 77.6c0 7.1-5.8 12.9-12.9 12.9S0 84.7 0 77.6s5.8-12.9 12.9-12.9h12.9v12.9zm6.4 0c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9v32.3c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V77.6z" fill="#e01e5a" />
                                                    <path d="M45.1 25.8c-7.1 0-12.9-5.8-12.9-12.9S38 0 45.1 0s12.9 5.8 12.9 12.9v12.9H45.1zm0 6.4c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H12.9C5.8 58 0 52.2 0 45.1s5.8-12.9 12.9-12.9h32.2z" fill="#36c5f0" />
                                                    <path d="M97 45.1c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9-5.8 12.9-12.9 12.9H97V45.1zm-6.4 0c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V12.9C77.7 5.8 83.5 0 90.6 0s12.9 5.8 12.9 12.9v32.2z" fill="#2eb67d" />
                                                    <path d="M77.7 97c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9-12.9-5.8-12.9-12.9V97h12.9zm0-6.4c-7.1 0-12.9-5.8-12.9-12.9s5.8-12.9 12.9-12.9h32.3c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H77.7z" fill="#ecb22e" />
                                                </svg>
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
