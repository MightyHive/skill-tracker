"use client";

import { useState } from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Mail, Users, Loader2 } from "lucide-react";

interface SendReminderDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    emails: string[];
    userNames?: string[];
    onConfirm: () => Promise<void>;
    isBulk?: boolean;
}

export function SendReminderDialog({
    open,
    onOpenChange,
    emails,
    userNames,
    onConfirm,
    isBulk = false
}: SendReminderDialogProps) {
    const [sending, setSending] = useState(false);

    const handleConfirm = async () => {
        setSending(true);
        try {
            await onConfirm();
        } finally {
            setSending(false);
            onOpenChange(false);
        }
    };

    const recipientCount = emails.length;
    const recipientText = isBulk
        ? `${recipientCount} team member${recipientCount > 1 ? "s" : ""}`
        : userNames?.[0] || emails[0];

    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent className="max-w-lg">
                <AlertDialogHeader>
                    <div className="flex items-center gap-4 mb-2">
                        <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
                            {isBulk ? (
                                <Users className="w-6 h-6 text-blue-600" />
                            ) : (
                                <Mail className="w-6 h-6 text-blue-600" />
                            )}
                        </div>
                        <AlertDialogTitle className="text-2xl font-bold">
                            Send Skills Assessment Reminder?
                        </AlertDialogTitle>
                    </div>
                    <AlertDialogDescription className="text-base leading-relaxed space-y-4 pt-2">
                        <p>
                            {isBulk ? (
                                <>
                                    You're about to send a reminder email to{" "}
                                    <span className="font-semibold text-blue-600">{recipientCount}</span>{" "}
                                    team member{recipientCount > 1 ? "s" : ""} who haven't completed their skills assessment.
                                </>
                            ) : (
                                <>
                                    You're about to send a reminder email to{" "}
                                    <span className="font-semibold text-blue-600">{recipientText}</span>.
                                </>
                            )}
                        </p>

                        <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 space-y-2">
                            <p className="font-semibold text-blue-900 text-sm">📧 Email will include:</p>
                            <ul className="text-sm text-blue-800 space-y-1 ml-4 list-disc">
                                <li>A friendly reminder to complete their assessment</li>
                                <li>Direct link to skills page with "Not Informed" filter</li>
                                <li>Estimated time: 5-10 minutes</li>
                                <li>Benefits of completing the assessment</li>
                            </ul>
                        </div>

                        {isBulk && recipientCount > 5 && (
                            <p className="text-amber-600 text-sm font-medium bg-amber-50 border border-amber-100 rounded-lg p-3">
                                ⚠️ You're sending to {recipientCount} people. Make sure this is intentional.
                            </p>
                        )}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="gap-2 sm:gap-2">
                    <AlertDialogCancel disabled={sending} className="sm:mr-0">
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={handleConfirm}
                        disabled={sending}
                        className="bg-blue-600 hover:bg-blue-700 text-white min-w-[120px]"
                    >
                        {sending ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Sending...
                            </>
                        ) : (
                            <>
                                <Mail className="w-4 h-4 mr-2" />
                                Send Reminder{isBulk && recipientCount > 1 ? "s" : ""}
                            </>
                        )}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
