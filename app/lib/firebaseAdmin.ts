import "server-only";
import { initializeApp, getApps, cert, getApp, ServiceAccount } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

// Get service account from environment variable (for Vercel) or local file (for dev)
function getServiceAccount(): ServiceAccount | null {
    console.log("=== Firebase Admin: Finding Service Account ===");

    // Priority 1: FIREBASE_SERVICE_ACCOUNT_JSON environment variable (JSON string)
    // This is the recommended approach for Vercel deployment
    const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (serviceAccountJson) {
        try {
            console.log("Found FIREBASE_SERVICE_ACCOUNT_JSON env variable");
            const parsed = JSON.parse(serviceAccountJson);
            console.log("✓ Parsed successfully from env, project_id:", parsed.project_id);
            return parsed as ServiceAccount;
        } catch (e: any) {
            console.error("✗ Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON:", e.message);
        }
    }

    // Priority 2: Local file for development (only in non-edge runtime)
    // Using dynamic import to avoid issues during build
    if (typeof process !== 'undefined' && process.cwd) {
        try {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const fs = require('fs');
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const path = require('path');

            const filePath = path.join(process.cwd(), 'service-account.json');
            console.log("Checking local file:", filePath);

            if (fs.existsSync(filePath)) {
                console.log("✓ Found service account at:", filePath);
                const content = fs.readFileSync(filePath, 'utf-8');
                const parsed = JSON.parse(content);
                console.log("✓ Parsed successfully, project_id:", parsed.project_id);
                return parsed as ServiceAccount;
            }
        } catch (e: any) {
            console.log("Local file check skipped or failed:", e.message);
        }
    }

    console.warn("❌ No service account found. Set FIREBASE_SERVICE_ACCOUNT_JSON env variable.");
    return null;
}

export function createFirebaseAdminApp() {
    if (getApps().length > 0) {
        return getApp();
    }

    const serviceAccount = getServiceAccount();

    if (serviceAccount) {
        console.log("Initializing Firebase Admin with projectId:", (serviceAccount as any).project_id);
        return initializeApp({
            credential: cert(serviceAccount),
            projectId: (serviceAccount as any).project_id
        });
    }

    // Fallback to default (Google Cloud Run / Vercel auto-creds)
    console.log("Initializing Firebase Admin with default credentials");
    return initializeApp();
}

export function getAdminFirestore() {
    const app = createFirebaseAdminApp();
    return getFirestore(app);
}
