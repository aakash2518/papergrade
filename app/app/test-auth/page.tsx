import { currentUser } from '@clerk/nextjs/server'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

export default async function TestAuthPage() {
    const user = await currentUser()

    if (!user) {
        return (
            <div className="p-10 text-center">
                <h1 className="text-2xl font-bold text-red-600">Not Signed In</h1>
                <p>Please use the Sign In button in the header.</p>
            </div>
        )
    }

    const supabase = await createClient()

    // Fetch profile to see credits
    // Note: We use the Clerk User ID as the Supabase Profile ID
    const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

    return (
        <div className="p-10 max-w-2xl mx-auto space-y-6">
            <h1 className="text-3xl font-bold border-b pb-2">Auth & Credit System Test</h1>

            <div className="bg-green-50 p-6 rounded-lg border border-green-200">
                <h2 className="text-xl font-semibold mb-4 text-green-800">✅ Authentication (Clerk)</h2>
                <ul className="space-y-2">
                    <li><strong>User ID:</strong> {user.id}</li>
                    <li><strong>Email:</strong> {user.emailAddresses[0]?.emailAddress}</li>
                    <li><strong>Name:</strong> {user.firstName} {user.lastName}</li>
                </ul>
            </div>

            <div className={`p-6 rounded-lg border ${profile ? 'bg-blue-50 border-blue-200' : 'bg-red-50 border-red-200'}`}>
                <h2 className={`text-xl font-semibold mb-4 ${profile ? 'text-blue-800' : 'text-red-800'}`}>
                    {profile ? '✅ Database Connection (Supabase)' : '❌ Database Connection Failed'}
                </h2>

                {profile ? (
                    <ul className="space-y-2">
                        <li className="text-2xl font-bold text-blue-600">
                            Credits: {profile.credits}
                        </li>
                        <li className="text-sm text-gray-500">
                            Fingerprint: {profile.device_fingerprint || 'Not set'}
                        </li>
                        <li className="text-sm text-gray-500">
                            Created At: {new Date(profile.created_at).toLocaleString()}
                        </li>
                    </ul>
                ) : (
                    <div>
                        <p className="font-semibold">Could not find profile for this user.</p>
                        <p className="text-sm mt-2 text-gray-600">Possible reasons:</p>
                        <ul className="list-disc list-inside text-sm text-gray-600 ml-2">
                            <li>CreditSync hasn't run yet (refresh page?)</li>
                            <li>RLS Policy blocking access</li>
                            <li>Foreign Key constraint error (Clerk user not in `auth.users`)</li>
                            <li>Error: {error?.message}</li>
                        </ul>
                    </div>
                )}
            </div>
        </div>
    )
}
