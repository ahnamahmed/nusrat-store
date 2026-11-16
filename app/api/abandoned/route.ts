import { NextResponse } from "next/server";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const scriptUrl = process.env.NEWSLETTER_WEBHOOK_URL;

        if (!scriptUrl) {
            return NextResponse.json({ error: "Missing webhook URL" }, { status: 500 });
        }

        await fetch(scriptUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                ...body,
                type: "abandoned",
                capturedAt: new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" }),
            }),
        });

        return NextResponse.json({ success: true });
    } catch {
        return NextResponse.json({ error: "Failed to log abandoned lead" }, { status: 500 });
    }
}