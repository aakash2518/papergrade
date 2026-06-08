import nodemailer from 'nodemailer';

// Admin email for notifications
const ADMIN_EMAIL = process.env.ADMIN_ALERT_EMAIL || 'admin@papergrade.in';

// Simple transporter using environment variables
// For production, use a proper email service like SendGrid, Mailgun, or AWS SES
const createTransporter = () => {
    // Option 1: Gmail (for development - enable "Less secure app access" or use App Passwords)
    // Option 2: Custom SMTP
    const smtpConfig = {
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: false,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    };

    return nodemailer.createTransport(smtpConfig);
};

export async function sendQuotaExceededEmail(details: {
    modelsTried: string[];
    errorMessage: string;
    timestamp: Date;
}) {
    // Only send if SMTP is configured
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
        console.warn("⚠️ SMTP not configured. Would have sent quota alert email.");
        console.log("Quota Alert Details:", JSON.stringify(details, null, 2));
        return { sent: false, reason: 'SMTP not configured' };
    }

    try {
        const transporter = createTransporter();

        const mailOptions = {
            from: `"PaperGrade Alert" <${process.env.SMTP_USER}>`,
            to: ADMIN_EMAIL,
            subject: '🚨 PaperGrade: AI API Quota Exceeded',
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #ef4444;">⚠️ API Quota Exceeded</h2>
                    <p>All Gemini AI models have hit their quota limits.</p>
                    
                    <h3>Details:</h3>
                    <ul>
                        <li><strong>Models Tried:</strong> ${details.modelsTried.join(', ')}</li>
                        <li><strong>Time:</strong> ${details.timestamp.toISOString()}</li>
                        <li><strong>Error:</strong> ${details.errorMessage}</li>
                    </ul>
                    
                    <h3>Action Required:</h3>
                    <p>Please update the API keys in your environment configuration or wait for quota reset.</p>
                    
                    <hr style="margin: 20px 0; border: none; border-top: 1px solid #e5e5e5;">
                    <p style="color: #888; font-size: 12px;">This is an automated alert from PaperGrade.</p>
                </div>
            `,
        };

        await transporter.sendMail(mailOptions);
        console.log("✅ Quota alert email sent to:", ADMIN_EMAIL);
        return { sent: true };

    } catch (error: any) {
        console.error("Failed to send quota alert email:", error.message);
        return { sent: false, reason: error.message };
    }
}

// Log quota exceeded to Firestore for monitoring
export async function logQuotaExceeded(details: {
    modelsTried: string[];
    errorMessage: string;
}) {
    try {
        const { getAdminFirestore } = await import('@/lib/firebaseAdmin');
        const db = getAdminFirestore();

        await db.collection('system_logs').add({
            type: 'quota_exceeded',
            modelsTried: details.modelsTried,
            errorMessage: details.errorMessage,
            timestamp: new Date(),
            resolved: false
        });

        console.log("Logged quota exceeded event to Firestore");
    } catch (e) {
        console.error("Failed to log quota event:", e);
    }
}
