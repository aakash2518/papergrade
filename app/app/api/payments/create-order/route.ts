import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';

// Credit plans
const PLANS: Record<string, { amount: number; credits: number; name: string }> = {
    basic: { amount: 3000, credits: 30, name: 'Basic Pack' },      // ₹30 = 3000 paise
    pro: { amount: 8000, credits: 100, name: 'Pro Pack' },         // ₹80 = 8000 paise
    enterprise: { amount: 80000, credits: 1000, name: 'Enterprise Pack' }, // ₹800 = 80000 paise
};

export async function POST(req: NextRequest) {
    try {
        const { plan, userId, userEmail, userName } = await req.json();

        if (!plan || !userId) {
            return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
        }

        const selectedPlan = PLANS[plan];
        if (!selectedPlan) {
            return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
        }

        // Check env variables
        const keyId = process.env.RAZORPAY_KEY_ID;
        const keySecret = process.env.RAZORPAY_KEY_SECRET;

        if (!keyId || !keySecret) {
            return NextResponse.json({ error: 'Razorpay not configured' }, { status: 500 });
        }

        // Initialize Razorpay inside handler
        const razorpay = new Razorpay({
            key_id: keyId,
            key_secret: keySecret,
        });

        // Get the base URL for callback
        const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

        // Create Payment Link (Hosted Checkout)
        const paymentLink = await razorpay.paymentLink.create({
            amount: selectedPlan.amount,
            currency: 'INR',
            accept_partial: false,
            description: `${selectedPlan.name} - ${selectedPlan.credits} Credits`,
            customer: {
                name: userName || 'Customer',
                email: userEmail || '',
            },
            notify: {
                sms: false,
                email: false,
            },
            reminder_enable: false,
            notes: {
                plan,
                credits: selectedPlan.credits.toString(),
                userId,
            },
            callback_url: `${baseUrl}/api/payments/callback?userId=${userId}&credits=${selectedPlan.credits}&plan=${plan}`,
            callback_method: 'get',
        });

        return NextResponse.json({
            paymentUrl: paymentLink.short_url,
            credits: selectedPlan.credits,
            planName: selectedPlan.name,
        });

    } catch (error: any) {
        return NextResponse.json({
            error: error.message || 'Failed to create payment link',
        }, { status: 500 });
    }
}
