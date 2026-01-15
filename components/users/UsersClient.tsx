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
    Crown, Loader2
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
import { Progress } from "@/components/ui/progress";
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
    profile_completeness: number;
    created_at: string;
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
    const [newUserEmail, setNewUserEmail] = useState("");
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

    const createUser = async () => {
        if (!newUserEmail.trim()) {
            toast.error("Please enter an email address");
            return;
        }

        setCreatingUser(true);
        try {
            const response = await fetch("/api/admin/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: newUserEmail.trim() }),
            });

            if (!response.ok) throw new Error("Failed to create user");

            const newUser = await response.json();
            setUsers(prev => [...prev, newUser]);
            toast.success("User invitation sent");
            setIsCreateDialogOpen(false);
            setNewUserEmail("");
        } catch (error) {
            toast.error("Failed to create user");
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
                    className="bg-blue-600 hover:bg-blue-700 h-11 px-6"
                >
                    <UserPlus className="w-4 h-4 mr-2" />
                    Create User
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
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Profile</th>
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
                                                {users.some(u => u.manager_id === user.id) ? (
                                                    <div className="flex flex-col items-center gap-1" title="Managing others">
                                                        <Shield className="w-5 h-5 text-green-600 fill-green-50" />
                                                        <span className="text-[10px] font-bold text-green-700 uppercase">Manager</span>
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
                                            <div className="flex items-center gap-3 w-32">
                                                <Progress value={user.profile_completeness} className="h-2 w-full bg-gray-100" />
                                                <span className="text-xs font-bold text-gray-500 whitespace-nowrap">{user.profile_completeness}%</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex justify-center">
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
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Create New User</h2>
                        <p className="text-gray-500 mb-6">Enter the email address to invite a new user</p>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">Email Address</label>
                                <Input
                                    type="email"
                                    placeholder="user@example.com"
                                    value={newUserEmail}
                                    onChange={(e) => setNewUserEmail(e.target.value)}
                                    onKeyDown={(e) => e.key === "Enter" && createUser()}
                                    className="h-11"
                                />
                            </div>
                            <div className="flex justify-end gap-3 pt-4">
                                <Button
                                    variant="outline"
                                    onClick={() => {
                                        setIsCreateDialogOpen(false);
                                        setNewUserEmail("");
                                    }}
                                    disabled={creatingUser}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    onClick={createUser}
                                    disabled={creatingUser}
                                    className="bg-blue-600 hover:bg-blue-700"
                                >
                                    {creatingUser ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Creating...
                                        </>
                                    ) : (
                                        "Create User"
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

