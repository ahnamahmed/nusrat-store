import { NextResponse } from "next/server";
import { sendMetaCapiEvent } from "@/lib/metaCapi";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const rawPhone = typeof body.phone === "string" ? body.phone.trim().replace(/[\s-]/g, "") : "";
        const email = typeof body.email === "string" ? body.email.trim() : "";
        const customSource = typeof body.source === "string" ? body.source.trim() : "";

        const timestamp = new Date().toLocaleString("en-US", {
            timeZone: "Asia/Dhaka",
            dateStyle: "medium",
            timeStyle: "short",
        });

        const webhookUrl = process.env.NEWSLETTER_WEBHOOK_URL;
        const botToken = process.env.TELEGRAM_BOT_TOKEN;
        const chatId = process.env.TELEGRAM_CHAT_ID;

        if (rawPhone) {
            if (!/^(?:\+?880|0)1[3-9]\d{8}$/.test(rawPhone)) {
                return NextResponse.json(
                    { success: false, error: "A valid Bangladeshi mobile number is required." },
                    { status: 400 }
                );
            }

            const normalizedPhone = rawPhone.startsWith("+880")
                ? rawPhone.slice(1)
                : rawPhone.startsWith("880")
                    ? rawPhone
                    : `88${rawPhone}`;
            const sourceLabel = customSource || "arabian-jubba-collection-01";

            if (webhookUrl) {
                await fetch(webhookUrl, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        phone: normalizedPhone,
                        source: sourceLabel,
                        subscribedAt: timestamp,
                    }),
                }).catch((err) => console.error("Webhook forwarding error:", err));
            }

            if (botToken && chatId) {
                const message = `
📱 <b>NEW WHATSAPP SUBSCRIBER</b>
━━━━━━━━━━━━━━━━━━
📞 <b>WhatsApp:</b> <code>${normalizedPhone}</code>
🕒 <b>Time:</b> ${timestamp}
🏷️ <b>Source:</b> ${sourceLabel}
      `.trim();

                await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        chat_id: chatId,
                        text: message,
                        parse_mode: "HTML",
                    }),
                }).catch((err) => console.error("Telegram alert error:", err));
            }

            const eventId =
                typeof body.eventId === "string" && body.eventId.trim()
                    ? body.eventId.trim()
                    : `lead_${Date.now()}`;
            const clientIp =
                req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
                req.headers.get("x-real-ip") ||
                undefined;
            const clientUserAgent = req.headers.get("user-agent") || undefined;
            const sourceUrl =
                (typeof body.sourceUrl === "string" && body.sourceUrl.trim()) ||
                req.headers.get("referer") ||
                "https://www.nusratpunjabi.com/arabian-jubba-collection-01";

            await sendMetaCapiEvent({
                eventName: "Lead",
                eventId,
                sourceUrl,
                clientIp,
                clientUserAgent,
                fbp: typeof body.fbp === "string" ? body.fbp : undefined,
                fbc: typeof body.fbc === "string" ? body.fbc : undefined,
                externalId:
                    typeof body.external_id === "string" ? body.external_id : undefined,
                customer: {
                    phone: normalizedPhone,
                    country: "bd",
                },
                customData: {
                    content_name: "WhatsApp Collection Alert",
                },
            }).catch((err) => console.error("Meta CAPI Lead error:", err));

            return NextResponse.json({ success: true, eventId });
        }

        if (!email || !email.includes("@")) {
            return NextResponse.json(
                { success: false, error: "A valid email address is required." },
                { status: 400 }
            );
        }

        // 1. Forward to external webhook (n8n / Google Sheet) if configured in .env.local
        if (webhookUrl) {
            await fetch(webhookUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email,
                    source: "Nusrat Panjabi Website Footer",
                    subscribedAt: timestamp,
                }),
            }).catch((err) => console.error("Webhook forwarding error:", err));
        }

        // 2. Alert to your existing Telegram bot
        if (botToken && chatId) {
            const message = `
📩 <b>NEW NEWSLETTER SUBSCRIBER</b>
━━━━━━━━━━━━━━━━━━
📧 <b>Email:</b> <code>${email}</code>
🕒 <b>Time:</b> ${timestamp}
🏷️ <b>Source:</b> Footer Newsletter Box
      `.trim();

            await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    chat_id: chatId,
                    text: message,
                    parse_mode: "HTML",
                }),
            }).catch((err) => console.error("Telegram alert error:", err));
        }

        const emailEventId =
            typeof body.eventId === "string" && body.eventId.trim()
                ? body.eventId.trim()
                : `lead_${Date.now()}`;
        const clientIp =
            req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
            req.headers.get("x-real-ip") ||
            undefined;
        const clientUserAgent = req.headers.get("user-agent") || undefined;
        const sourceUrl =
            (typeof body.sourceUrl === "string" && body.sourceUrl.trim()) ||
            req.headers.get("referer") ||
            "https://www.nusratpunjabi.com";

        await sendMetaCapiEvent({
            eventName: "Lead",
            eventId: emailEventId,
            sourceUrl,
            clientIp,
            clientUserAgent,
            fbp: typeof body.fbp === "string" ? body.fbp : undefined,
            fbc: typeof body.fbc === "string" ? body.fbc : undefined,
            externalId:
                typeof body.external_id === "string" ? body.external_id : undefined,
            customer: {
                email,
                country: "bd",
            },
            customData: {
                content_name: "Email Collection Alert",
            },
        }).catch((err) => console.error("Meta CAPI Lead error:", err));

        return NextResponse.json({ success: true, eventId: emailEventId });
    } catch (error) {
        console.error("Newsletter error:", error);
        return NextResponse.json(
            { success: false, error: "Internal server error" },
            { status: 500 }
        );
    }
}