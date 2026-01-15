import { google } from "googleapis";

export interface DirectoryUser {
    id: string;
    name: string;
    email: string;
    image?: string;
}

// Mock data for development when credentials are missing
const MOCK_USERS: DirectoryUser[] = [
    { id: "1001", name: "Yoann Leny", email: "yoann.leny@monks.com", image: "https://github.com/yoann-leny.png" },
    { id: "1002", name: "John Doe", email: "john.doe@monks.com" },
    { id: "1003", name: "Jane Smith", email: "jane.smith@monks.com" },
    { id: "1004", name: "Adam Brown", email: "adam.brown@monks.com" },
    { id: "1005", name: "Sophie Martin", email: "sophie.martin@monks.com" },
];

export async function searchDirectoryUsers(query: string): Promise<DirectoryUser[]> {
    const serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n");
    const adminUserEmail = process.env.GOOGLE_ADMIN_USER_EMAIL;

    if (!serviceAccountEmail || !privateKey || !adminUserEmail) {
        console.warn("GOOGLE_DIRECTORY: Missing credentials. Using mock data.");
        return MOCK_USERS.filter(user =>
            user.name.toLowerCase().includes(query.toLowerCase()) ||
            user.email.toLowerCase().includes(query.toLowerCase())
        );
    }

    try {
        const auth = new google.auth.JWT({
            email: serviceAccountEmail,
            key: privateKey,
            scopes: ["https://www.googleapis.com/auth/admin.directory.user.readonly"],
            subject: adminUserEmail,
        });

        const admin = google.admin({ version: "directory_v1", auth });
        const response = await admin.users.list({
            customer: "my_customer",
            query: `name:'${query}' email:'${query}'`,
            maxResults: 10,
            viewType: "domain_public",
        });

        return (response.data.users || []).map(user => ({
            id: user.id || user.primaryEmail || "",
            name: user.name?.fullName || "",
            email: user.primaryEmail || "",
            image: user.thumbnailPhotoUrl || undefined,
        }));
    } catch (error) {
        console.error("GOOGLE_DIRECTORY: Search failed", error);
        throw error;
    }
}
