import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { adminDb } from '@/lib/firebase/admin';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            userId,
            credits
        } = await req.json();

        if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !userId || !credits) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        // 1. Verify signature
        const body = razorpay_order_id + '|' + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
            .update(body)
            .digest('hex');

        if (expectedSignature !== razorpay_signature) {
            console.error('Signature mismatch');
            return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
        }

        // 2. Add credits to user account
        const userRef = adminDb.collection('users').doc(userId);
        const userSnap = await userRef.get();

        if (!userSnap.exists) {
            // Create user if not exists
            await userRef.set({
                credits: credits,
                createdAt: FieldValue.serverTimestamp(),
            });
        } else {
            // Increment existing credits
            await userRef.update({
                credits: FieldValue.increment(credits),
                lastPurchaseAt: FieldValue.serverTimestamp(),
            });
        }

        // 3. Log the transaction
        await adminDb.collection('transactions').add({
            userId,
            credits,
            razorpay_order_id,
            razorpay_payment_id,
            type: 'purchase',
            createdAt: FieldValue.serverTimestamp(),
        });

        console.log(`Added ${credits} credits to user ${userId}`);

        return NextResponse.json({
            success: true,
            message: `${credits} credits added successfully`
        });
    } catch (error: any) {
        console.error('Verify Payment Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
