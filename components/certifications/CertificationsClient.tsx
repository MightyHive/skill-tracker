"use client";

import { useState, useEffect, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import {
    Card, CardContent, CardHeader, CardTitle, CardDescription
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from "@/components/ui/table";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
    Upload, FileText, Calendar, Shield, Trash2, ExternalLink, Loader2, AlertCircle
} from "lucide-react";
import { apiCall } from "@/lib/supabase";
import { toast } from "sonner";
import { cn, formatDate, getTimeSince } from "@/lib/utils";

interface CertificationsClientProps {
    user: {
        id: string;
        role: string;
    };
}

export function CertificationsClient({ user }: CertificationsClientProps) {
    const [certifications, setCertifications] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [newCert, setNewCert] = useState({
        certification_name: "",
        issuing_organization: "",
        issue_date: "",
        expiry_date: "",
        credential_id: "",
        verification_url: "",
        file_url: "",
    });

    useEffect(() => {
        loadCertifications();
    }, [user.id]);

    const loadCertifications = async () => {
        try {
            setLoading(true);
            const data = await apiCall(`/api/certifications/user/${user.id}`);
            setCertifications(data);
        } catch (error) {
            toast.error("Failed to load certifications");
        } finally {
            setLoading(false);
        }
    };

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (!file) return;

        if (file.size > 10 * 1024 * 1024) {
            toast.error("File size exceeds 10MB limit");
            return;
        }

        setUploading(true);
        try {
            const formData = new FormData();
            formData.append("file", file);

            const response = await fetch("/api/upload", {
                method: "POST",
                body: formData,
            });

            if (!response.ok) throw new Error("Upload failed");

            const { url } = await response.json();
            setNewCert(prev => ({ ...prev, file_url: url }));
            toast.success("File uploaded successfully");
        } catch (error) {
            toast.error("Upload failed");
        } finally {
            setUploading(false);
        }
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            "application/pdf": [".pdf"],
            "image/*": [".png", ".jpg", ".jpeg"],
        },
        maxFiles: 1,
    });

    const handleSaveCert = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await apiCall(`/api/certifications/user/${user.id}`, {
                method: "POST",
                body: JSON.stringify(newCert),
            });
            toast.success("Certification saved");
            setIsDialogOpen(false);
            setNewCert({
                certification_name: "",
                issuing_organization: "",
                issue_date: "",
                expiry_date: "",
                credential_id: "",
                verification_url: "",
                file_url: "",
            });
            loadCertifications();
        } catch (error) {
            toast.error("Failed to save certification");
        }
    };

    const deleteCert = async (id: string) => {
        if (!confirm("Are you sure you want to delete this certification?")) return;
        try {
            // Logic for deletion (we might need a DELETE method in API)
            toast.info("Delete functionality coming soon");
        } catch (error) {
            toast.error("Failed to delete certification");
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
        );
    }

    const expiringCerts = certifications.filter(c => {
        if (!c.expiry_date) return false;
        const exp = new Date(c.expiry_date);
        const now = new Date();
        const in90Days = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);
        return exp > now && exp <= in90Days;
    });

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Manage Certifications</h1>
                    <p className="text-gray-500">Track and upload your professional certificates.</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="bg-blue-600 hover:bg-blue-700">
                            <Upload className="w-4 h-4 mr-2" />
                            Add Certification
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                            <DialogTitle>Add New Certification</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSaveCert} className="space-y-4 pt-4">
                            <div className="space-y-2">
                                <Label>Certification Name</Label>
                                <Input
                                    required
                                    value={newCert.certification_name}
                                    onChange={e => setNewCert(prev => ({ ...prev, certification_name: e.target.value }))}
                                    placeholder="e.g. AWS Certified Solutions Architect"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Issuing Organization</Label>
                                <Input
                                    required
                                    value={newCert.issuing_organization}
                                    onChange={e => setNewCert(prev => ({ ...prev, issuing_organization: e.target.value }))}
                                    placeholder="e.g. Amazon Web Services"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Issue Date</Label>
                                    <Input
                                        type="date"
                                        value={newCert.issue_date}
                                        onChange={e => setNewCert(prev => ({ ...prev, issue_date: e.target.value }))}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Expiry Date</Label>
                                    <Input
                                        type="date"
                                        value={newCert.expiry_date}
                                        onChange={e => setNewCert(prev => ({ ...prev, expiry_date: e.target.value }))}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label>Credential ID</Label>
                                <Input
                                    value={newCert.credential_id}
                                    onChange={e => setNewCert(prev => ({ ...prev, credential_id: e.target.value }))}
                                    placeholder="Optional"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Verification URL</Label>
                                <Input
                                    type="url"
                                    value={newCert.verification_url}
                                    onChange={e => setNewCert(prev => ({ ...prev, verification_url: e.target.value }))}
                                    placeholder="https://..."
                                />
                            </div>

                            <div className="space-y-2">
                                <Label>Upload Certificate File (Optional)</Label>
                                <div
                                    {...getRootProps()}
                                    className={cn(
                                        "border-2 border-dashed rounded-lg p-6 text-center transition-colors cursor-pointer",
                                        isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-blue-400"
                                    )}
                                >
                                    <input {...getInputProps()} />
                                    {uploading ? (
                                        <Loader2 className="w-8 h-8 text-blue-500 animate-spin mx-auto" />
                                    ) : newCert.file_url ? (
                                        <div className="flex items-center justify-center gap-2 text-teal-600 font-medium">
                                            <Shield className="w-6 h-6" />
                                            <span>File uploaded ready!</span>
                                        </div>
                                    ) : (
                                        <div className="space-y-1">
                                            <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                                            <p className="text-sm font-medium text-gray-700">Click to upload or drag and drop</p>
                                            <p className="text-xs text-gray-500">PDF, JPG, PNG (max 10MB)</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="pt-4 flex justify-end gap-3">
                                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">Save Certification</Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {expiringCerts.length > 0 && (
                <Card className="bg-amber-50 border-amber-200">
                    <CardContent className="pt-6 flex items-start gap-4">
                        <AlertCircle className="w-6 h-6 text-amber-600 shrink-0" />
                        <div>
                            <h3 className="font-bold text-amber-900">Upcoming Expirations</h3>
                            <p className="text-sm text-amber-700 mb-4">
                                You have {expiringCerts.length} certification(s) expiring within the next 90 days.
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {expiringCerts.map(c => (
                                    <Badge key={c.id} variant="outline" className="bg-white text-amber-700 border-amber-200">
                                        {c.certification_name} ({formatDate(c.expiry_date)})
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Your Certifications</CardTitle>
                    <CardDescription>View and manage all your verified professional credentials.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Certification</TableHead>
                                <TableHead>Organization</TableHead>
                                <TableHead>Issued</TableHead>
                                <TableHead>Expires</TableHead>
                                <TableHead>Credential ID</TableHead>
                                <TableHead>Verification</TableHead>
                                <TableHead>Proof</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {certifications.length > 0 ? (
                                certifications.map((cert) => (
                                    <TableRow key={cert.id}>
                                        <TableCell className="font-medium">{cert.certification_name}</TableCell>
                                        <TableCell>{cert.issuing_organization}</TableCell>
                                        <TableCell>{cert.issue_date ? formatDate(cert.issue_date) : "-"}</TableCell>
                                        <TableCell>
                                            <span className={cn(
                                                "font-medium",
                                                cert.expiry_date && new Date(cert.expiry_date) < new Date() ? "text-red-500" : ""
                                            )}>
                                                {cert.expiry_date ? formatDate(cert.expiry_date) : "No expiry"}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <span className="text-sm text-gray-600">
                                                {cert.credential_id || <span className="text-gray-400 italic text-xs">-</span>}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            {cert.verification_url ? (
                                                <a href={cert.verification_url} target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-800 flex items-center gap-1">
                                                    <ExternalLink className="w-4 h-4" />
                                                    Verify
                                                </a>
                                            ) : (
                                                <span className="text-gray-400 italic text-xs">-</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            {cert.file_url ? (
                                                <a href={cert.file_url} target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-800 flex items-center gap-1">
                                                    <FileText className="w-4 h-4" />
                                                    View
                                                </a>
                                            ) : (
                                                <span className="text-gray-400 italic text-xs">No file</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right space-x-2">
                                            <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => deleteCert(cert.id)}>
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-10 text-gray-500">
                                        No certifications found. Click &quot;Add Certification&quot; to record your first one.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
