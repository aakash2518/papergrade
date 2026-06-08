import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';

// GET - Fetch all users
export async function GET() {
    // Security: Only allow in development
    if (process.env.NODE_ENV !== 'development') {
        return NextResponse.json({ error: 'Not Found' }, { status: 404 });
    }

    try {
        const usersSnapshot = await adminDb.collection('users').get();
        const users: any[] = [];

        usersSnapshot.forEach((doc) => {
            const data = doc.data();
            users.push({
                uid: doc.id,
                email: data.email || 'N/A',
                credits: data.credits || 0,
                createdAt: data.createdAt?.toDate?.() || null,
            });
        });

        return NextResponse.json({ users });
    } catch (error: any) {
        console.error('Error fetching users:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

// POST - Update user credits
export async function POST(req: NextRequest) {
    // Security: Only allow in development
    if (process.env.NODE_ENV !== 'development') {
        return NextResponse.json({ error: 'Not Found' }, { status: 404 });
    }

    try {
        const { uid, action, amount } = await req.json();

        if (!uid || !action) {
            return NextResponse.json({ error: 'Missing uid or action' }, { status: 400 });
        }

        const userRef = adminDb.collection('users').doc(uid);
        const userSnap = await userRef.get();

        if (!userSnap.exists) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }

        const currentCredits = userSnap.data()?.credits || 0;
        let newCredits = currentCredits;

        if (action === 'add') {
            newCredits = currentCredits + (amount || 1);
        } else if (action === 'set') {
            newCredits = amount || 0;
        } else if (action === 'reset') {
            newCredits = 0;
        }

        await userRef.update({
            credits: newCredits,
            updatedAt: FieldValue.serverTimestamp()
        });

        return NextResponse.json({ success: true, credits: newCredits });
    } catch (error: any) {
        console.error('Error updating credits:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
