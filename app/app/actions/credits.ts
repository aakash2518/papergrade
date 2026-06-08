'use server'

import { adminDb } from '@/lib/firebase/admin'
import { headers } from 'next/headers'
import { FieldValue } from 'firebase-admin/firestore'

export async function claimCredits(fingerprint: string, uid: string) {
    if (!uid) {
        return { error: 'User ID is required' }
    }

    // 1. IP Address Check
    const headersList = await headers()
    const ip = headersList.get('x-forwarded-for') || 'unknown'

    if (ip !== 'unknown') {
        const bannedIpSnap = await adminDb.collection('banned_ips').where('ip', '==', ip).get()
        if (!bannedIpSnap.empty) {
            return { error: 'Access denied.' }
        }
    }

    const userRef = adminDb.collection('users').doc(uid)
    const userSnap = await userRef.get()

    if (!userSnap.exists) {
        return { error: 'User profile not found' }
    }

    const userData = userSnap.data()

    // 2. Already claimed free trial?
    if (userData?.creditsClaimedAt) {
        return { message: 'You have already claimed your free credits.' }
    }

    // 3. Fingerprint Check (Global)
    if (fingerprint) {
        const fpQuery = await adminDb.collection('users')
            .where('fingerprint', '==', fingerprint)
            .get()

        if (!fpQuery.empty) {
            // Provide a generic message or be specific depending on UX preference
            return { error: 'This device has already claimed the free trial.' }
        }
    }

    // 4. Grant Credits
    try {
        await userRef.update({
            credits: 30,
            fingerprint: fingerprint,
            ipAddress: ip,
            creditsClaimedAt: FieldValue.serverTimestamp()
        })
        return { message: 'Success! 30 Free Credits added.' }
    } catch (error: any) {
        console.error('Error granting credits:', error)
        return { error: 'Failed to add credits.' }
    }
}

/**
 * Check user's current credit balance (backend only)
 */
export async function checkCredits(uid: string): Promise<{ credits: number } | { error: string }> {
    if (!uid) {
        return { error: 'User ID is required' }
    }

    try {
        const userRef = adminDb.collection('users').doc(uid)
        const userSnap = await userRef.get()

        if (!userSnap.exists) {
            return { error: 'User not found' }
        }

        const userData = userSnap.data()
        return { credits: userData?.credits || 0 }
    } catch (error: any) {
        console.error('Error checking credits:', error)
        return { error: 'Failed to check credits' }
    }
}

/**
 * Deduct 1 credit after successful evaluation (backend only)
 */
export async function deductCredit(uid: string): Promise<{ success: boolean; remainingCredits?: number } | { error: string }> {
    if (!uid) {
        return { error: 'User ID is required' }
    }

    try {
        const userRef = adminDb.collection('users').doc(uid)
        const userSnap = await userRef.get()

        if (!userSnap.exists) {
            return { error: 'User not found' }
        }

        const userData = userSnap.data()
        const currentCredits = userData?.credits || 0

        if (currentCredits <= 0) {
            return { error: 'No credits remaining' }
        }

        const newCredits = currentCredits - 1
        await userRef.update({
            credits: newCredits,
            lastUsedAt: FieldValue.serverTimestamp()
        })

        console.log(`Deducted 1 credit for user ${uid}. Remaining: ${newCredits}`)
        return { success: true, remainingCredits: newCredits }
    } catch (error: any) {
        console.error('Error deducting credit:', error)
        return { error: 'Failed to deduct credit' }
    }
}
