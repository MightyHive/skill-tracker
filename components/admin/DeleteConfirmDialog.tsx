"use client";

import { useState } from "react";
import { SkillCatalog } from "@/types";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface DeleteConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    skill: SkillCatalog | null;
    affectedUsers: number;
    onSuccess: () => void;
}

export function DeleteConfirmDialog({
    open,
    onOpenChange,
    skill,
    affectedUsers,
    onSuccess,
}: DeleteConfirmDialogProps) {
    const [loading, setLoading] = useState(false);
    const [confirmation, setConfirmation] = useState("");

    const handleDelete = async () => {
        if (!skill) return;

        if (confirmation !== skill.name) {
            toast.error("Skill name does not match");
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`/api/admin/skills/${skill.id}`, {
                method: "DELETE",
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || "Failed to delete skill");
            }

            const result = await response.json();
            toast.success(result.message || "Skill deleted successfully");
            setConfirmation("");
            onOpenChange(false);
            onSuccess();
        } catch (error: any) {
            toast.error(error.message || "Failed to delete skill");
        } finally {
            setLoading(false);
        }
    };

    if (!skill) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-red-600">
                        <AlertTriangle className="w-5 h-5" />
                        Delete Skill
                    </DialogTitle>
                    <DialogDescription>
                        This action cannot be undone. This will permanently delete the skill and remove all associated data.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg space-y-2">
                        <p className="text-sm font-semibold text-red-900">
                            Skill: {skill.name}
                        </p>
                        <p className="text-sm text-red-700">
                            {affectedUsers > 0 ? (
                                <>
                                    This will affect <strong>{affectedUsers}</strong> user{affectedUsers !== 1 ? 's' : ''} who have assessed this skill.
                                </>
                            ) : (
                                "No users have assessed this skill yet."
                            )}
                        </p>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="confirm-delete">
                            Type <strong>{skill.name}</strong> to confirm deletion
                        </Label>
                        <Input
                            id="confirm-delete"
                            value={confirmation}
                            onChange={(e) => setConfirmation(e.target.value)}
                            placeholder={skill.name}
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                            setConfirmation("");
                            onOpenChange(false);
                        }}
                        disabled={loading}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={handleDelete}
                        disabled={loading || confirmation !== skill.name}
                    >
                        {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        Delete Skill
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
