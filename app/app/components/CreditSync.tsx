'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import FingerprintJS from '@fingerprintjs/fingerprintjs'
import { claimCredits } from '@/app/actions/credits'

export function CreditSync() {
    const { user, loading } = useAuth()
    const [synced, setSynced] = useState(false)

    useEffect(() => {
        if (loading || !user || synced) return

        const syncCredits = async () => {
            try {
                const fp = await FingerprintJS.load()
                const result = await fp.get()
                const fingerprint = result.visitorId

                // Call the server action with fingerprint and firebase uid
                await claimCredits(fingerprint, user.uid)
                setSynced(true)
            } catch (error) {
                console.error('Failed to sync credits:', error)
            }
        }

        syncCredits()
    }, [loading, user, synced])

    return null
}
