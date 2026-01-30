"use client";

import { useState, useEffect, useMemo } from "react";
import {
    Users, Gauge, Ribbon, Mail, ChevronDown, ChevronRight,
    X, TrendingUp, CheckCircle2, Loader2
} from "lucide-react";
import {
    Accordion, AccordionContent, AccordionItem, AccordionTrigger
} from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { apiCall } from "@/lib/supabase";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useViewMode } from "@/contexts/ViewModeContext";
import { SlackButton } from "@/components/ui/SlackButton";
import { SendReminderDialog } from "@/components/cockpit/SendReminderDialog";


interface CockpitClientProps {
    user: {
        id: string;
        role: string;
    };
}

export function CockpitClient({ user }: CockpitClientProps) {
    const [loading, setLoading] = useState(true);
    const [cockpitData, setCockpitData] = useState<any[]>([]);
    const { viewMode, setViewMode } = useViewMode();

    // Dialog state
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedEmails, setSelectedEmails] = useState<string[]>([]);
    const [selectedNames, setSelectedNames] = useState<string[]>([]);
    const [isBulkReminder, setIsBulkReminder] = useState(false);

    useEffect(() => {
        loadCockpitData();
    }, [viewMode]); // Reload when viewMode changes

    const loadCockpitData = async () => {
        setLoading(true);
        const viewAsManager = user.role === "admin" && viewMode === "manager";
        const result = await apiCall(`/api/cockpit/data?viewAsManager=${viewAsManager}`);
        if (result) setCockpitData(result);
        setLoading(false);
    };

    const stats = useMemo(() => {
        if (!cockpitData.length) return { categories: 0, avg: 0, skills: 0, members: 0 };

        const totalCategories = cockpitData.length;
        const sumAvg = cockpitData.reduce((acc, cat) => acc + cat.avgCompletion, 0);
        const avgCompletion = Math.round(sumAvg / totalCategories);
        const uniqueSkillsCount = cockpitData.reduce((acc, cat) => acc + cat.skillCount, 0);

        // Count unique members (they are repeated per category, so take from first category)
        const uniqueMembersCount = cockpitData[0]?.people?.length || 0;

        return {
            categories: totalCategories,
            avg: avgCompletion,
            skills: uniqueSkillsCount,
            members: uniqueMembersCount
        };
    }, [cockpitData]);

    const openReminderDialog = (email: string, name: string) => {
        setSelectedEmails([email]);
        setSelectedNames([name]);
        setIsBulkReminder(false);
        setDialogOpen(true);
    };

    const openBulkReminderDialog = () => {
        if (!cockpitData.length || !cockpitData[0].people) return;

        const pendingUsers = cockpitData[0].people.filter((p: any) => p.progress < 100);

        if (pendingUsers.length === 0) {
            toast.success("Everyone is compliant! 🎉");
            return;
        }

        setSelectedEmails(pendingUsers.map((p: any) => p.email));
        setSelectedNames(pendingUsers.map((p: any) => p.name));
        setIsBulkReminder(true);
        setDialogOpen(true);
    };

    const sendReminderEmails = async () => {
        try {
            const result = await apiCall("/api/send-reminder", {
                method: "POST",
                body: JSON.stringify({
                    emails: selectedEmails,
                    userName: user.id
                })
            });

            if (result?.success) {
                toast.success(
                    isBulkReminder
                        ? `Reminder sent to ${selectedEmails.length} team member${selectedEmails.length > 1 ? "s" : ""}! 📧`
                        : `Reminder sent to ${selectedNames[0]}! 📧`
                );
            } else {
                throw new Error("Failed to send reminders");
            }
        } catch (error) {
            console.error("Error sending reminders:", error);
            toast.error("Failed to send reminder emails. Please try again.");
        }
    };

    return (
        <div className="space-y-10 py-2">
            {/* Header Section */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-2">
                    <h1 className="text-4xl font-black text-[#0F172A] tracking-tight">Team Compliance</h1>
                    <div className="flex items-center gap-2 text-lg text-[#64748B] font-medium leading-relaxed">
                        {cockpitData.length > 0 && cockpitData[0].people && (
                            <span className="text-sm">
                                {cockpitData[0].people.length} people found
                            </span>
                        )}
                    </div>
                </div>

                {/* View Mode Toggle - Only show for admins */}
                {user.role === 'admin' && (
                    <div className="flex items-center gap-3 bg-white px-4 py-3 rounded-xl border border-gray-200 shadow-sm">
                        <span className={`text-sm font-bold transition-colors ${viewMode === 'manager' ? 'text-green-700' : 'text-gray-400'}`}>
                            My Team
                        </span>
                        <Switch
                            checked={viewMode === 'admin'}
                            onCheckedChange={(checked) => {
                                const newMode = checked ? 'admin' : 'manager';
                                setViewMode(newMode);
                            }}
                            className="data-[state=checked]:bg-blue-600 data-[state=unchecked]:bg-green-600"
                        />
                        <span className={`text-sm font-bold transition-colors ${viewMode === 'admin' ? 'text-blue-700' : 'text-gray-400'}`}>
                            All People
                        </span>
                    </div>
                )}

                {/* Completion Percentage Scorecard */}
                <div className="flex items-center gap-4 bg-gradient-to-br from-blue-500 to-blue-600 p-6 rounded-2xl shadow-lg min-w-[240px]">
                    <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                        <Gauge className="w-7 h-7 text-white" />
                    </div>
                    <div>
                        <p className="text-white/80 text-xs font-bold uppercase tracking-wider">Overall Completion</p>
                        <p className="text-4xl font-black text-white leading-none mt-1">{stats.avg}%</p>
                    </div>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                    {
                        label: "Total Members",
                        value: stats.members,
                        icon: Users,
                        color: "text-blue-600",
                        bg: "bg-blue-50",
                        action: true // Flag to show action button
                    },
                    { label: "Avg Completion", value: `${stats.avg}%`, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
                    { label: "Total Skills", value: stats.skills, icon: TrendingUp, color: "text-orange-600", bg: "bg-orange-50" },
                ].map((stat, idx) => (
                    <div key={idx} className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-300 group relative">
                        <div className="flex items-center gap-5">
                            <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 duration-300", stat.bg)}>
                                <stat.icon className={cn("w-7 h-7", stat.color)} />
                            </div>
                            <div>
                                <p className="text-sm font-bold text-[#64748B] uppercase tracking-wider">{stat.label}</p>
                                <p className="text-3xl font-black text-[#0F172A] mt-1">{stat.value}</p>
                            </div>
                            {/* Action Button for Total Members */}
                            {stat.action && (
                                <div className="absolute top-8 right-8">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={openBulkReminderDialog}
                                        className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 hover:bg-blue-100 hover:text-blue-700 transition-colors"
                                        title="Email users with incomplete profiles"
                                    >
                                        <Mail className="w-5 h-5" />
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Main Content */}
            <div className="space-y-6">
                {loading ? (
                    <div className="flex flex-col items-center justify-center py-32 space-y-4">
                        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                        <p className="text-[#64748B] font-bold animate-pulse">Analyzing team progress...</p>
                    </div>
                ) : cockpitData.length > 0 ? (
                    <Accordion type="multiple" defaultValue={[cockpitData[0].category]} className="space-y-6">
                        {cockpitData.map((catData) => (
                            <AccordionItem
                                key={catData.category}
                                value={catData.category}
                                className="border-none bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300"
                            >
                                <AccordionTrigger className="px-8 py-8 hover:no-underline group">
                                    <div className="flex items-center justify-between w-full pr-4 text-left">
                                        <div className="flex items-center gap-5">
                                            <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center text-blue-600 border border-gray-100 group-hover:bg-blue-50 group-hover:border-blue-100 transition-colors">
                                                <Ribbon className="w-6 h-6" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-3">
                                                    <h3 className="text-2xl font-black text-[#0F172A] leading-none">{catData.category}</h3>
                                                    <span className="bg-[#F1F5F9] text-[#64748B] text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider">
                                                        {catData.skillCount} skills
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="hidden lg:flex items-center gap-12 min-w-[400px]">
                                            <div className="flex-1 space-y-3">
                                                <div className="flex justify-between text-[11px] font-black text-[#64748B] uppercase tracking-widest">
                                                    <span>Category Mastery</span>
                                                    <span>{catData.avgCompletion}%</span>
                                                </div>
                                                <Progress value={catData.avgCompletion} className="h-3 bg-[#F8FAFC] border border-[#F1F5F9]" />
                                            </div>
                                            <div className="flex items-center gap-2 text-[#64748B] min-w-[80px] justify-end">
                                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                                <span className="text-sm font-bold">{catData.informedCount} <span className="opacity-40">/ {catData.totalPossible}</span></span>
                                            </div>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-8 pb-8 pt-2">
                                    <div className="grid grid-cols-1 gap-4 border-t border-gray-50 pt-8">
                                        {catData.people.map((person: any) => (
                                            <div key={person.id} className="group/row flex items-center justify-between p-5 bg-[#F8FAFC] rounded-2xl hover:bg-white hover:shadow-lg hover:ring-1 hover:ring-blue-100 transition-all duration-300">
                                                <div className="flex items-center gap-5">
                                                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center text-white text-xl font-black shadow-lg shadow-blue-200 ring-4 ring-white">
                                                        {person.name.charAt(0)}
                                                    </div>
                                                    <div className="space-y-0.5">
                                                        <p className="font-black text-[#0F172A] text-lg">{person.name}</p>
                                                        <p className="text-sm font-medium text-[#64748B]">{person.email}</p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-10">
                                                    <div className="hidden md:block w-[240px] space-y-2">
                                                        <div className="flex justify-between text-[10px] font-black text-[#64748B] uppercase tracking-widest">
                                                            <span>Individual Progress</span>
                                                            <span className="text-blue-600">{person.progress}%</span>
                                                        </div>
                                                        <Progress value={person.progress} className="h-2 bg-white border border-gray-100" />
                                                    </div>

                                                    <div className="flex items-center gap-6">
                                                        <div className="flex items-center gap-4 text-sm font-bold">
                                                            <div className="flex items-center gap-1.5 text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100">
                                                                <CheckCircle2 className="w-4 h-4" />
                                                                {person.informedCount}
                                                            </div>
                                                            <div className="flex items-center gap-1.5 text-red-600 bg-red-50 px-3 py-1.5 rounded-xl border border-red-100">
                                                                <X className="w-4 h-4" />
                                                                {person.totalCount - person.informedCount}
                                                            </div>
                                                        </div>

                                                        <SlackButton
                                                            email={person.email}
                                                            slackId={person.slack_id}
                                                            name={person.name}
                                                            size="icon"
                                                            showLabel={false}
                                                            className="w-12 h-12"
                                                        />
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => openReminderDialog(person.email, person.name)}
                                                            className="w-12 h-12 rounded-xl bg-white border border-gray-100 text-[#64748B] hover:text-blue-600 hover:bg-blue-50 hover:border-blue-100 hover:shadow-md transition-all duration-300"
                                                        >
                                                            <Mail className="w-5 h-5" />
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                ) : (
                    <div className="text-center py-32 bg-gray-50/50 rounded-[40px] border-2 border-dashed border-gray-200">
                        <Gauge className="w-16 h-16 text-gray-300 mx-auto mb-6" />
                        <h3 className="text-2xl font-black text-gray-900 mb-2">No compliance data found</h3>
                        <p className="text-gray-500 max-w-sm mx-auto font-medium">We couldn't find any skill progress data for the selected criteria.</p>
                    </div>
                )}
            </div>

            {/* Send Reminder Dialog */}
            <SendReminderDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                emails={selectedEmails}
                userNames={selectedNames}
                onConfirm={sendReminderEmails}
                isBulk={isBulkReminder}
            />
        </div>
    );
}
