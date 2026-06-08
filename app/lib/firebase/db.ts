import { db } from "./config";
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs, serverTimestamp } from "firebase/firestore";

export interface UserProfile {
    uid: string;
    email: string | null;
    credits: number;
    fingerprint?: string;
    createdAt: any;
}

export const USERS_COLLECTION = "users";
export const BANNED_COLLECTION = "banned_ips";

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
    const docRef = doc(db, USERS_COLLECTION, uid);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
        return docSnap.data() as UserProfile;
    }
    return null;
}

export async function createUserProfile(uid: string, email: string | null) {
    const userRef = doc(db, USERS_COLLECTION, uid);
    // Check if exists first to avoid overwriting
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
        await setDoc(userRef, {
            uid,
            email,
            credits: 0, // Default 0, claimed via action later
            createdAt: serverTimestamp(),
        });
    }
}

export async function isFingerprintUsed(fingerprint: string): Promise<boolean> {
    const usersRef = collection(db, USERS_COLLECTION);
    const q = query(usersRef, where("fingerprint", "==", fingerprint));
    const querySnapshot = await getDocs(q);
    return !querySnapshot.empty;
}
