import { NextResponse } from "next/server";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const webhookUrl =
            process.env.APPS_SCRIPT_URL || process.env.NEWSLETTER_WEBHOOK_URL;

        if (!webhookUrl) {
            return NextResponse.json(
                { success: false, message: "Webhook URL not configured" },
                { status: 200 }
            );
        }

        const payload = {
            type: "review",
            date: body.date || new Date().toLocaleDateString("en-US"),
            name: body.name || "",
            email: body.email || "",
            rating: body.rating || 5,
            product: body.product || "General",
            title: body.title || "",
            comment: body.comment || "",
            status: "Pending",
        };

        const response = await fetch(webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!response.ok) {
            throw new Error(`Apps Script responded with ${response.status}`);
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Review webhook error:", error);
        return NextResponse.json(
            { success: false, message: "Failed to save review" },
            { status: 500 }
        );
    }
}