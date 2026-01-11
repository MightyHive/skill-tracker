"use client";

import { useState, useCallback } from "react";
import {
    Card, CardContent, CardHeader, CardTitle, CardDescription
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Settings, Upload, FileJson, AlertTriangle, Loader2, CheckCircle2, Info
} from "lucide-react";
import Papa from "papaparse";
import { toast } from "sonner";

interface AdminClientProps {
    user: {
        id: string;
        role: string;
    };
}

export function AdminClient({ user }: AdminClientProps) {
    const [importing, setImporting] = useState(false);
    const [preview, setPreview] = useState<any[]>([]);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: (results) => {
                const validRows = results.data.filter((row: any) => row.name && row.category);
                setPreview(validRows);
                toast.info(`Parsed ${validRows.length} valid skills from CSV`);
            },
            error: (error) => {
                toast.error("Failed to parse CSV file");
            }
        });
    };

    const handleImport = async () => {
        if (preview.length === 0) return;

        setImporting(true);
        try {
            const response = await fetch("/api/admin/skills/import", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(preview),
            });

            if (!response.ok) throw new Error("Import failed");

            const result = await response.json();
            toast.success(result.message);
            setPreview([]);
        } catch (error) {
            toast.error("Failed to import skills");
        } finally {
            setImporting(false);
        }
    };

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">Admin Controls</h1>
                <p className="text-gray-500">System management, skill catalog updates, and advanced settings.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Bulk Import */}
                <Card className="border-0 shadow-sm border-gray-100">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Upload className="w-5 h-5 text-blue-600" />
                            Bulk Skill Import
                        </CardTitle>
                        <CardDescription>Upload a CSV file to add or update multiple skills at once.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div className="p-8 border-2 border-dashed rounded-xl text-center space-y-4">
                            <input
                                type="file"
                                id="csv-upload"
                                className="hidden"
                                accept=".csv"
                                onChange={handleFileUpload}
                            />
                            <label
                                htmlFor="csv-upload"
                                className="cursor-pointer inline-flex flex-col items-center gap-2"
                            >
                                <FileJson className="w-12 h-12 text-gray-400" />
                                <span className="text-sm font-medium text-blue-600 hover:text-blue-800">Choose CSV File</span>
                                <span className="text-xs text-gray-500">Headers: name, category, description</span>
                            </label>
                        </div>

                        {preview.length > 0 && (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-bold text-gray-700">{preview.length} skills ready to import</span>
                                    <Button
                                        onClick={handleImport}
                                        disabled={importing}
                                        className="bg-blue-600 hover:bg-blue-700"
                                    >
                                        {importing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                                        Confirm Import
                                    </Button>
                                </div>
                                <div className="max-h-[300px] overflow-y-auto border rounded-md">
                                    <table className="w-full text-xs">
                                        <thead className="bg-gray-50 sticky top-0">
                                            <tr>
                                                <th className="px-3 py-2 text-left">Name</th>
                                                <th className="px-3 py-2 text-left">Category</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {preview.slice(0, 50).map((row, i) => (
                                                <tr key={i}>
                                                    <td className="px-3 py-2">{row.name}</td>
                                                    <td className="px-3 py-2">{row.category}</td>
                                                </tr>
                                            ))}
                                            {preview.length > 50 && (
                                                <tr>
                                                    <td colSpan={2} className="px-3 py-2 text-center text-gray-400 italic">
                                                        + {preview.length - 50} more items
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* System Status */}
                <div className="space-y-6">
                    <Card className="border-0 shadow-sm border-gray-100">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Settings className="w-5 h-5 text-gray-500" />
                                System Preferences
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                <div className="flex items-start gap-3">
                                    <Info className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-sm font-bold text-gray-900">Google Domain Restriction</p>
                                        <p className="text-xs text-gray-500">Currently restricted to @monks.com</p>
                                    </div>
                                </div>
                                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                            </div>

                            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                <div className="flex items-start gap-3">
                                    <AlertTriangle className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
                                    <div>
                                        <p className="text-sm font-bold text-gray-900">Certificate Retention</p>
                                        <p className="text-xs text-gray-500">Files stored in &quot;certifications&quot; bucket</p>
                                    </div>
                                </div>
                                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
