import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { OnboardingData } from '@/lib/types/onboarding';

export interface UserOnboardingData extends Partial<OnboardingData> {
    user?: {
        uid: string;
        email: string | null;
        displayName: string | null;
        photoURL: string | null;
    };
    completed_at?: Date;
    onboarding_version?: string;
}

/**
 * Fetch onboarding data for a user
 * @param uid - Firebase user ID
 * @returns Onboarding data or null if not found
 */
export async function getOnboardingData(uid: string): Promise<UserOnboardingData | null> {
    try {
        const docRef = doc(db, 'users', uid, 'profile', 'onboarding');
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            return docSnap.data() as UserOnboardingData;
        }
        return null;
    } catch (error) {
        console.error('Failed to fetch onboarding data:', error);
        return null;
    }
}

/**
 * Check if user has completed onboarding
 * @param uid - Firebase user ID
 * @returns Boolean indicating if onboarding is complete
 */
export async function hasCompletedOnboarding(uid: string): Promise<boolean> {
    try {
        const docRef = doc(db, 'users', uid, 'profile', 'onboarding');
        const docSnap = await getDoc(docRef);
        return docSnap.exists();
    } catch (error) {
        console.error('Failed to check onboarding status:', error);
        return false;
    }
}
