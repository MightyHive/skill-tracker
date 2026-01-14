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
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

interface EditSkillDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    skill: SkillCatalog | null;
    categories: string[];
    onSuccess: () => void;
}

export function EditSkillDialog({
    open,
    onOpenChange,
    skill,
    categories,
    onSuccess,
}: EditSkillDialogProps) {
    const [loading, setLoading] = useState(false);
    const [name, setName] = useState(skill?.name || "");
    const [category, setCategory] = useState(skill?.category || "");
    const [description, setDescription] = useState(skill?.description || "");

    // Update form when skill changes
    useState(() => {
        if (skill) {
            setName(skill.name);
            setCategory(skill.category);
            setDescription(skill.description || "");
        }
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!skill || !name || !category) {
            toast.error("Name and category are required");
            return;
        }

        setLoading(true);
        try {
            const response = await fetch(`/api/admin/skills/${skill.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name,
                    category,
                    description: description || undefined,
                }),
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(errorText || "Failed to update skill");
            }

            toast.success("Skill updated successfully");
            onOpenChange(false);
            onSuccess();
        } catch (error: any) {
            toast.error(error.message || "Failed to update skill");
        } finally {
            setLoading(false);
        }
    };

    if (!skill) return null;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle>Edit Skill</DialogTitle>
                        <DialogDescription>
                            Update the skill information. Changes will be reflected for all users.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="grid gap-2">
                            <Label htmlFor="edit-name">Skill Name *</Label>
                            <Input
                                id="edit-name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-category">Category *</Label>
                            <Select value={category} onValueChange={setCategory}>
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {categories.map((cat) => (
                                        <SelectItem key={cat} value={cat}>
                                            {cat}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="edit-description">Description</Label>
                            <Textarea
                                id="edit-description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                rows={3}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={loading}
                        >
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Save Changes
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
