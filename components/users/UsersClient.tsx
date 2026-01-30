"use client";

import { useState, useEffect, useMemo } from "react";
import {
    Card, CardContent, CardHeader, CardTitle, CardDescription
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Search, Filter, RefreshCcw, UserPlus, Trash2,
    Shield, UserCheck, Users as UsersIcon, Mail,
    Crown, Loader2, X, Eye
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DirectorySelector } from "./DirectorySelector";
import {
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

interface Profile {
    id: string;
    email: string;
    name: string;
    image: string | null;
    role: "team_member" | "manager" | "admin";
    title: string | null;
    team: string | null;
    department: string | null;
    manager_id: string | null;
    manager_name: string | null;
    profile_completeness: number;
    created_at: string;
    // Computed fields
    total_team_members?: number;
    is_manager?: boolean;
}

interface UsersClientProps {
    currentUser: {
        id: string;
        role: string;
    };
}

export function UsersClient({ currentUser }: UsersClientProps) {
    const [users, setUsers] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [roleFilter, setRoleFilter] = useState("all");
    const [updatingIds, setUpdatingIds] = useState<Set<string>>(new Set());
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
    const [selectedUsers, setSelectedUsers] = useState<any[]>([]);
    const [creatingUser, setCreatingUser] = useState(false);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const response = await fetch("/api/admin/users");
            if (!response.ok) throw new Error("Failed to fetch users");
            const data = await response.json();
            setUsers(data);
        } catch (error) {
            toast.error("Failed to load users");
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);



    const stats = useMemo(() => {
        const managerIds = new Set(users.filter(u => u.manager_id).map(u => u.manager_id));
        return {
            total: users.length,
            admins: users.filter(u => u.role === "admin").length,
            managers: users.filter(u => managerIds.has(u.id) && u.role !== "admin").length,
            teamMembers: users.filter(u => !managerIds.has(u.id) && u.role !== "admin").length
        };
    }, [users]);

    const filteredUsers = useMemo(() => {
        const managerIds = new Set(users.filter(u => u.manager_id).map(u => u.manager_id));

        return users.filter(user => {
            const matchesSearch =
                user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                user.email.toLowerCase().includes(searchQuery.toLowerCase());

            let matchesRole = true;
            if (roleFilter === "admin") {
                matchesRole = user.role === "admin";
            } else if (roleFilter === "manager") {
                matchesRole = managerIds.has(user.id);
            } else if (roleFilter === "team_member") {
                matchesRole = !managerIds.has(user.id) && user.role !== "admin";
            }

            return matchesSearch && matchesRole;
        });
    }, [users, searchQuery, roleFilter]);

    const updateUser = async (userId: string, updates: Partial<Profile>) => {
        setUpdatingIds(prev => new Set(prev).add(userId));
        try {
            const response = await fetch(`/api/admin/users/${userId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updates),
            });

            if (!response.ok) throw new Error("Update failed");

            const updatedUser = await response.json();
            setUsers(prev => prev.map(u => u.id === userId ? updatedUser : u));
            toast.success("User updated successfully");
        } catch (error) {
            toast.error("Failed to update user");
            console.error(error);
        } finally {
            setUpdatingIds(prev => {
                const next = new Set(prev);
                next.delete(userId);
                return next;
            });
        }
    };

    const handleRoleToggle = (userId: string, isAdmin: boolean) => {
        const nextRole: "admin" | "team_member" = isAdmin ? "team_member" : "admin";
        updateUser(userId, { role: nextRole });
    };

    const impersonateUser = async (userId: string, userName: string) => {
        if (!confirm(`Start impersonation session as "${userName}"? You will be viewing the application as this user.`)) return;

        setUpdatingIds(prev => new Set(prev).add(userId));
        try {
            const response = await fetch("/api/admin/impersonate", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId }),
            });

            if (!response.ok) throw new Error("Impersonation failed");

            toast.success(`Now viewing as ${userName}`);

            // Reload to activate impersonation
            window.location.href = "/";
        } catch (error) {
            toast.error("Failed to start impersonation");
            console.error(error);
            setUpdatingIds(prev => {
                const next = new Set(prev);
                next.delete(userId);
                return next;
            });
        }
    };

    const deleteUser = async (userId: string, userName: string) => {
        if (!confirm(`Are you sure you want to delete user "${userName}"? This action cannot be undone.`)) return;

        setUpdatingIds(prev => new Set(prev).add(userId));
        try {
            const response = await fetch(`/api/admin/users/${userId}`, {
                method: "DELETE",
            });

            if (!response.ok) throw new Error("Delete failed");

            setUsers(prev => prev.filter(u => u.id !== userId));
            toast.success("User deleted successfully");
        } catch (error) {
            toast.error("Failed to delete user");
        } finally {
            setUpdatingIds(prev => {
                const next = new Set(prev);
                next.delete(userId);
                return next;
            });
        }
    };

    const createUsers = async () => {
        if (selectedUsers.length === 0) {
            toast.error("Please select at least one person to add");
            return;
        }

        setCreatingUser(true);
        try {
            const response = await fetch("/api/admin/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    users: selectedUsers.map(u => ({
                        email: u.email,
                        name: u.name,
                        image: u.image
                    }))
                }),
            });

            if (!response.ok) throw new Error("Failed to add users");

            const result = await response.json();

            if (result.created && result.created.length > 0) {
                setUsers(prev => [...prev, ...result.created]);
                toast.success(`Successfully added ${result.created.length} users`);
            }

            if (result.failed && result.failed.length > 0) {
                result.failed.forEach((f: any) => {
                    toast.error(`Failed to add ${f.email}: ${f.message || "Unknown error"}`);
                });
            }

            setIsCreateDialogOpen(false);
            setSelectedUsers([]);
        } catch (error) {
            toast.error("An error occurred while adding users");
            console.error(error);
        } finally {
            setCreatingUser(false);
        }
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 tracking-tight">User Management</h1>
                    <p className="text-gray-500 mt-1 text-lg">Manage user roles and permissions</p>
                </div>
                <Button
                    onClick={() => setIsCreateDialogOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 h-11 px-6 shadow-sm shadow-blue-200"
                >
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add User
                </Button>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="border-0 shadow-sm bg-white hover:shadow-md transition-shadow duration-200">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                                <UsersIcon className="w-6 h-6 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Total Users</p>
                                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-0 shadow-sm bg-white hover:shadow-md transition-shadow duration-200">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center">
                                <Crown className="w-6 h-6 text-red-600" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Admins</p>
                                <p className="text-2xl font-bold text-gray-900">{stats.admins}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-0 shadow-sm bg-white hover:shadow-md transition-shadow duration-200">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center">
                                <Shield className="w-6 h-6 text-indigo-600" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Managers</p>
                                <p className="text-2xl font-bold text-gray-900">{stats.managers}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-0 shadow-sm bg-white hover:shadow-md transition-shadow duration-200">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center">
                                <UserCheck className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Team Members</p>
                                <p className="text-2xl font-bold text-gray-900">{stats.teamMembers}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters and Controls */}
            <Card className="border-0 shadow-sm bg-white overflow-visible">
                <CardContent className="p-6">
                    <div className="flex flex-col gap-6">
                        <div className="relative group">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                            <Input
                                placeholder="Search by name or email..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-11 h-12 bg-gray-50/50 border-gray-200 focus:bg-white focus:ring-2 focus:ring-blue-500/20 rounded-xl transition-all"
                            />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <Filter className="w-4 h-4 text-gray-400" />
                                    <Select value={roleFilter} onValueChange={setRoleFilter}>
                                        <SelectTrigger className="w-[180px] h-10 rounded-lg">
                                            <SelectValue placeholder="All Roles" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Roles</SelectItem>
                                            <SelectItem value="team_member">Team Member</SelectItem>
                                            <SelectItem value="manager">Manager</SelectItem>
                                            <SelectItem value="admin">Admin</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm font-medium text-gray-500">
                                    Showing <span className="text-gray-900 font-bold">{filteredUsers.length}</span> of {users.length} users
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={fetchUsers}
                                    disabled={loading}
                                    className="h-10 px-4 rounded-lg hover:bg-gray-50"
                                >
                                    {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCcw className="h-4 w-4 mr-2" />}
                                    Refresh
                                </Button>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Users Table */}
            <Card className="border-0 shadow-sm bg-white overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50/50 border-b border-gray-100">
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">User</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Manager Status</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Admin Access</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Reports To</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td className="px-6 py-6" colSpan={6}>
                                            <div className="h-4 bg-gray-100 rounded w-3/4"></div>
                                        </td>
                                    </tr>
                                ))
                            ) : filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                                        No users found matching your search.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => (
                                    <tr key={user.id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="px-6 py-5">
                                            <div className="flex items-center gap-4">
                                                <Avatar className="h-11 w-11 rounded-lg border-2 border-white shadow-sm">
                                                    <AvatarImage src={user.image || ""} />
                                                    <AvatarFallback className="bg-blue-600 text-white rounded-lg font-bold text-sm">
                                                        {user.name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="flex flex-col">
                                                    <span className="text-base font-bold text-gray-900 leading-tight">{user.name}</span>
                                                    <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-0.5">
                                                        <Mail className="w-3 h-3" />
                                                        <span>{user.email}</span>
                                                    </div>
                                                    {user.title && (
                                                        <span className="text-xs text-gray-400 mt-0.5">{user.title}</span>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex justify-center">
                                                {(user.role === 'manager' || users.some(u => u.manager_id === user.id) || (user as any).is_manager) ? (
                                                    <div className="flex flex-col items-center gap-1" title={`Managing ${(user as any).total_team_members || 0} members (direct & indirect)`}>
                                                        <Shield className="w-5 h-5 text-green-600 fill-green-50" />
                                                        <span className="text-[10px] font-bold text-green-700 uppercase">Manager</span>
                                                        {((user as any).total_team_members || 0) > 0 && (
                                                            <span className="text-[10px] text-green-600 font-medium">
                                                                {(user as any).total_team_members} Member{((user as any).total_team_members) !== 1 ? 's' : ''}
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-col items-center gap-1" title="Individual contributor">
                                                        <UserCheck className="w-5 h-5 text-gray-300" />
                                                        <span className="text-[10px] font-bold text-gray-400 uppercase">IC</span>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex justify-center">
                                                <Switch
                                                    checked={user.role === "admin"}
                                                    onCheckedChange={() => handleRoleToggle(user.id, user.role === "admin")}
                                                    disabled={updatingIds.has(user.id) || user.id === currentUser.id}
                                                    className="data-[state=checked]:bg-red-600 data-[state=unchecked]:bg-gray-200"
                                                />
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex items-center">
                                                {user.manager_name ? (
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                                                            <Shield className="w-4 h-4 text-indigo-600" />
                                                        </div>
                                                        <span className="text-sm font-medium text-gray-900">{user.manager_name}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-sm text-gray-400 italic">No manager assigned</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex justify-center gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => impersonateUser(user.id, user.name)}
                                                    disabled={updatingIds.has(user.id) || user.id === currentUser.id}
                                                    className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 h-9 px-3"
                                                    title="Impersonate user"
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => deleteUser(user.id, user.name)}
                                                    disabled={updatingIds.has(user.id) || user.id === currentUser.id}
                                                    className="text-red-600 hover:text-red-700 hover:bg-red-50 h-9 px-3"
                                                    title="Delete user"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* Create User Dialog */}
            {isCreateDialogOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-2xl animate-in fade-in zoom-in duration-200">
                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900 leading-tight">Add Team Members</h2>
                                <p className="text-gray-500 mt-1">Search the organizational directory toprovision new accounts</p>
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                    setIsCreateDialogOpen(false);
                                    setSelectedUsers([]);
                                }}
                                className="rounded-full"
                            >
                                <X className="h-5 w-5" />
                            </Button>
                        </div>

                        <div className="space-y-8">
                            <div>
                                <label className="text-sm font-bold text-gray-700 mb-3 block uppercase tracking-wider">Select Colleagues</label>
                                <DirectorySelector
                                    onSelectionChange={setSelectedUsers}
                                    existingEmails={users.map(u => u.email)}
                                />
                                <div className="mt-4 flex items-center gap-2 text-xs text-gray-400">
                                    <Search className="w-3 h-3" />
                                    <span>Type at least 2 characters to search by name or email</span>
                                </div>
                            </div>

                            <div className="bg-blue-50/50 rounded-2xl p-6 border border-blue-100/50">
                                <div className="flex gap-4">
                                    <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center flex-shrink-0">
                                        <Mail className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-gray-900">Automated Onboarding</h4>
                                        <p className="text-sm text-gray-600 leading-relaxed mt-1">
                                            Added users will receive a branded welcome email to initialize their profile and complete their skills assessment.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <Button
                                    variant="ghost"
                                    onClick={() => {
                                        setIsCreateDialogOpen(false);
                                        setSelectedUsers([]);
                                    }}
                                    disabled={creatingUser}
                                    className="h-12 px-6 font-semibold"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    onClick={createUsers}
                                    disabled={creatingUser || selectedUsers.length === 0}
                                    className="bg-blue-600 hover:bg-blue-700 h-12 px-8 font-bold shadow-lg shadow-blue-200 rounded-xl transition-all active:scale-95 disabled:opacity-50"
                                >
                                    {creatingUser ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Adding {selectedUsers.length} Users...
                                        </>
                                    ) : (
                                        <>
                                            <UserPlus className="w-4 h-4 mr-2" />
                                            Add {selectedUsers.length > 0 ? `${selectedUsers.length} ` : ""}User{selectedUsers.length !== 1 ? 's' : ''}
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

