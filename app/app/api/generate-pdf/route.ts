import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { createAdminClient } from '@/utils/supabase/admin';
import { getAdminFirestore } from '@/lib/firebaseAdmin';

// Helper to generate PDF using pdf-lib (works in serverless)
const generatePDFBuffer = async (data: any): Promise<Uint8Array> => {
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let page = pdfDoc.addPage([595.28, 841.89]); // A4 size
    const { width, height } = page.getSize();

    let y = height - 50;
    const margin = 50;
    const lineHeight = 18;

    const drawText = (text: string, options: { bold?: boolean; size?: number; color?: any } = {}) => {
        // Sanitize text to remove characters that can't be encoded
        const safeText = String(text || '')
            .replace(/[\n\r\t]/g, ' ')  // Replace newlines/tabs with spaces
            .replace(/[^\x20-\x7E]/g, '') // Remove non-printable ASCII
            .trim();

        if (!safeText) return;

        const fontSize = options.size || 12;
        const selectedFont = options.bold ? boldFont : font;
        const color = options.color || rgb(0, 0, 0);

        // Word wrap if text is too long
        const maxWidth = width - margin * 2;
        const words = safeText.split(' ');
        let line = '';

        for (const word of words) {
            const testLine = line + word + ' ';
            const testWidth = selectedFont.widthOfTextAtSize(testLine, fontSize);

            if (testWidth > maxWidth && line !== '') {
                page.drawText(line.trim(), { x: margin, y, font: selectedFont, size: fontSize, color });
                y -= lineHeight;
                line = word + ' ';

                // Add new page if needed
                if (y < 50) {
                    page = pdfDoc.addPage([595.28, 841.89]);
                    y = height - 50;
                }
            } else {
                line = testLine;
            }
        }

        if (line.trim()) {
            page.drawText(line.trim(), { x: margin, y, font: selectedFont, size: fontSize, color });
            y -= lineHeight;
        }
    };

    // Header
    drawText('PaperGrade Evaluation Report', { bold: true, size: 20 });
    y -= 10;
    drawText(`Task ID: ${data.taskId}`);
    drawText(`Date: ${new Date().toLocaleDateString()}`);
    drawText(`Mode: ${data.mode}`);
    y -= 20;

    const result = data.result || {};

    if (data.mode === 'A') {
        drawText('Summary', { bold: true, size: 16 });
        drawText(result.summary || 'No summary available.');
        y -= 15;

        drawText('Questions & Answers', { bold: true, size: 16 });
        if (Array.isArray(result.questions)) {
            for (const q of result.questions) {
                y -= 10;
                drawText(`Q${q.q_no}: ${q.text}`, { bold: true });
                drawText(`Answer: ${q.answer}`);
                drawText(`Topic: ${q.topic} | Difficulty: ${q.difficulty}`, { color: rgb(0.4, 0.4, 0.4) });
            }
        }

    } else if (data.mode === 'B') {
        drawText('Score Card', { bold: true, size: 16 });
        drawText(`${result.total_score || 0} / ${result.max_score || 100}`, { bold: true, size: 24 });
        y -= 15;

        if (result.summary) {
            drawText(`Grade: ${result.summary.grade || 'N/A'}`);
            drawText(`Percentage: ${result.summary.percentage || 0}%`);
        }
        y -= 15;

        drawText('Detailed Evaluation', { bold: true, size: 16 });
        if (Array.isArray(result.evaluation)) {
            for (const item of result.evaluation) {
                y -= 10;
                const statusColor = item.status === 'Correct' ? rgb(0, 0.6, 0) :
                    (item.status === 'Incorrect' ? rgb(0.8, 0, 0) : rgb(0.8, 0.5, 0));
                drawText(`Q${item.q_no}: ${item.status}`, { bold: true, color: statusColor });
                drawText(`Student Answer: "${item.student_answer || 'N/A'}"`);
                drawText(`Marks: ${item.marks_awarded || 0}`);
                drawText(`Remark: ${item.remark || ''}`);
            }
        }

    } else {
        drawText('Analysis Summary', { bold: true, size: 16 });
        drawText(result.summary || 'No summary.');
        y -= 15;

        if (result.strengths?.length) {
            drawText('Strengths', { bold: true, size: 14 });
            result.strengths.forEach((s: string) => drawText(`+ ${s}`));
        }
        y -= 10;

        if (result.weaknesses?.length) {
            drawText('Weaknesses', { bold: true, size: 14 });
            result.weaknesses.forEach((w: string) => drawText(`- ${w}`));
        }

        if (result.completeness_score) {
            y -= 10;
            drawText(`Completeness: ${result.completeness_score}`);
        }
    }

    // Footer on last page
    page.drawText('Generated by PaperGrade AI', {
        x: margin,
        y: 30,
        font,
        size: 10,
        color: rgb(0.5, 0.5, 0.5)
    });

    return await pdfDoc.save();
};

export async function POST(req: NextRequest) {
    console.log("=== Generate PDF Route Called ===");
    try {
        const { taskId, userId } = await req.json();
        console.log("TaskID:", taskId, "UserID:", userId);

        if (!taskId) {
            return NextResponse.json({ error: 'Missing Task ID' }, { status: 400 });
        }

        // 1. Fetch Data from Firestore
        console.log("Getting Firestore...");
        const db = getAdminFirestore();
        console.log("Got Firestore, fetching doc...");
        const docRef = db.collection('evaluations').doc(taskId);
        const docSnap = await docRef.get();
        console.log("Doc exists:", docSnap.exists);

        if (!docSnap.exists) {
            return NextResponse.json({ error: 'Evaluation not found' }, { status: 404 });
        }

        const data = docSnap.data();

        // Security Check: Ensure user owns this data
        if (data?.userId && data.userId !== userId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }

        // 2. Generate PDF
        console.log("Generating PDF...");
        const pdfBytes = await generatePDFBuffer(data);
        console.log("PDF generated, size:", pdfBytes.length);

        // 3. Upload to Supabase Storage
        const supabase = createAdminClient();
        const filePath = `${userId}/${taskId}/report.pdf`;

        console.log("Uploading to Supabase bucket 'uploads'...");
        console.log("File path:", filePath);
        console.log("PDF size in bytes:", pdfBytes.length);

        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('uploads')
            .upload(filePath, pdfBytes, {
                contentType: 'application/pdf',
                upsert: true
            });

        if (uploadError) {
            console.error("Upload Error Full:", JSON.stringify(uploadError));
            throw new Error(`Upload Failed: ${uploadError.message}`);
        }
        console.log("Upload successful:", filePath, uploadData);

        // 4. Update Firestore with PDF Path
        await docRef.update({
            pdfPath: filePath,
            pdfGeneratedAt: new Date()
        });

        // 5. Generate Signed URL for download (works with private buckets)
        const { data: signedUrlData, error: signedError } = await supabase.storage
            .from('uploads')
            .createSignedUrl(filePath, 3600); // 1 hour expiry

        if (signedError) {
            console.error("Signed URL Error:", signedError);
        }

        return NextResponse.json({
            status: 'success',
            pdfPath: filePath,
            downloadUrl: signedUrlData?.signedUrl || null
        });

    } catch (error: any) {
        console.error("PDF Gen Error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
