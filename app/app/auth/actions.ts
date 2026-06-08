'use server'

import { createClient } from '@/utils/supabase/server'
import { headers } from 'next/headers'

export async function signup(formData: FormData, fingerprint: string) {
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const headersList = await headers()
    const ip = headersList.get('x-forwarded-for') || '127.0.0.1' // Fallback for local dev

    const supabase = await createClient()

    const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            data: {
                ip_address: ip,
                device_fingerprint: fingerprint,
            },
        },
    })

    if (error) {
        return { error: error.message }
    }

    return { success: true }
}

export async function signInWithGoogle() {
    const supabase = await createClient()
    const headersList = await headers()
    const origin = headersList.get('origin') || 'http://localhost:3000'

    const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
            redirectTo: `${origin}/auth/callback`,
        },
    })

    if (error) {
        return { error: error.message }
    }

    if (data.url) {
        return { url: data.url }
    }
}

export async function claimCredits(fingerprint: string) {
    const supabase = await createClient()

    const { data, error } = await supabase.rpc('claim_free_credits', {
        fingerprint,
    })

    if (error) {
        return { error: error.message }
    }

    return { message: data }
}
