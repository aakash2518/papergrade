import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAdminFirestore } from '@/lib/firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';

export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);

        const razorpay_payment_id = searchParams.get('razorpay_payment_id');
        const razorpay_payment_link_id = searchParams.get('razorpay_payment_link_id');
        const razorpay_payment_link_reference_id = searchParams.get('razorpay_payment_link_reference_id');
        const razorpay_payment_link_status = searchParams.get('razorpay_payment_link_status');
        const razorpay_signature = searchParams.get('razorpay_signature');
        const userId = searchParams.get('userId');
        const credits = parseInt(searchParams.get('credits') || '0');
        const plan = searchParams.get('plan');

        // Verify payment was successful
        if (razorpay_payment_link_status !== 'paid') {
            return NextResponse.redirect(new URL('/dashboard/credits?status=failed', req.url));
        }

        // Verify signature
        const body = razorpay_payment_link_id + '|' + razorpay_payment_link_reference_id + '|' + razorpay_payment_link_status + '|' + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
            .update(body)
            .digest('hex');

        if (expectedSignature !== razorpay_signature) {
            return NextResponse.redirect(new URL('/dashboard/credits?status=invalid', req.url));
        }

        if (!userId || !credits) {
            return NextResponse.redirect(new URL('/dashboard/credits?status=error', req.url));
        }

        // Add credits to user
        const db = getAdminFirestore();
        const userRef = db.collection('users').doc(userId);
        const userSnap = await userRef.get();

        if (!userSnap.exists) {
            await userRef.set({
                credits: credits,
                plan: plan || 'basic',
                createdAt: FieldValue.serverTimestamp(),
            });
        } else {
            await userRef.update({
                credits: FieldValue.increment(credits),
                plan: plan || userSnap.data()?.plan || 'basic',
                lastPurchaseAt: FieldValue.serverTimestamp(),
            });
        }

        // Log transaction
        await db.collection('transactions').add({
            userId,
            credits,
            plan,
            razorpay_payment_id,
            razorpay_payment_link_id,
            type: 'purchase',
            createdAt: FieldValue.serverTimestamp(),
        });

        // Redirect to success page
        return NextResponse.redirect(new URL(`/dashboard/credits?status=success&credits=${credits}`, req.url));

    } catch (error: any) {
        return NextResponse.redirect(new URL('/dashboard/credits?status=error', req.url));
    }
}
