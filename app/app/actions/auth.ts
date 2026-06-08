'use server'

import { adminDb } from '@/lib/firebase/admin'
import { FieldValue } from 'firebase-admin/firestore'

export async function syncUserProfile(uid: string, email: string | null) {
    if (!uid) return { error: 'UID required' }

    try {
        const userRef = adminDb.collection('users').doc(uid)
        const snap = await userRef.get()

        if (!snap.exists) {
            await userRef.set({
                uid,
                email,
                credits: 3, // 3 free credits on signup
                createdAt: FieldValue.serverTimestamp(),
            })
            console.log(`Created new profile for ${email} (${uid}) with 3 free credits`)
        }

        return { success: true }
    } catch (error: any) {
        console.error('Error syncing user profile:', error)
        return { error: error.message }
    }
}
