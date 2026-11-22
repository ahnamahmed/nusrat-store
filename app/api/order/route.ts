import { NextResponse } from "next/server";
import crypto from "crypto";
import { createOrderConfirmationToken } from "@/lib/orderToken";

export async function POST(req: Request) {
    try {
        const data = await req.json();
        const headers = req.headers;

        // Extract client IP and User Agent for Meta event matching
        const clientIp =
            headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
            headers.get("x-real-ip") ||
            "";
        const clientUserAgent = headers.get("user-agent") || "";

        const timestamp = new Date().toLocaleString("en-US", {
            timeZone: "Asia/Dhaka",
            dateStyle: "medium",
            timeStyle: "short",
        });

        const rawEventId = typeof data.eventId === "string" && data.eventId.trim()
            ? data.eventId.trim()
            : crypto.randomUUID();
        const orderId = rawEventId.startsWith("order_")
            ? rawEventId.slice("order_".length)
            : rawEventId;

        const productName = data.productName || data.productFullName || "Order";
        const firstName = data.customer?.name?.trim().split(/\s+/)[0] || "";
        const district = data.customer?.district || data.customer?.area || "";
        const sourceUrl =
            (typeof data.sourceUrl === "string" && data.sourceUrl) ||
            headers.get("referer") ||
            "https://nusratpanjabi.com";

        // Alert Telegram Bot with signed Meta Purchase confirmation button
        const botToken = process.env.TELEGRAM_BOT_TOKEN;
        const chatId = process.env.TELEGRAM_CHAT_ID;

        if (botToken && chatId) {
            const token = createOrderConfirmationToken(
                {
                    orderId,
                    phone: data.customer?.phone || "",
                    firstName,
                    district,
                    amount: Number(data.total) || 0,
                    fbp: typeof data.fbp === "string" ? data.fbp : undefined,
                    fbc: typeof data.fbc === "string" ? data.fbc : undefined,
                    ip: clientIp || undefined,
                    ua: clientUserAgent ? clientUserAgent.slice(0, 250) : undefined,
                    sourceUrl,
                },
                botToken
            );

            const host =
                headers.get("x-forwarded-host") ||
                headers.get("host") ||
                new URL(req.url).host;
            const proto =
                headers.get("x-forwarded-proto") ||
                (host.includes("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
            const confirmUrl = `${proto}://${host}/api/meta/confirm-purchase?token=${encodeURIComponent(token)}`;

            const message = `
🛍️ <b>NEW LANDING PAGE ORDER!</b>
━━━━━━━━━━━━━━━━━━━━
🆔 <b>Order ID:</b> <code>${orderId}</code>
📦 <b>Item:</b> ${productName}
🎨 <b>Color:</b> ${data.color || data.productColor || "Standard"}
📏 <b>Size:</b> ${data.size} ${data.quantity ? `(${data.quantity} pcs)` : ""}
💵 <b>Total:</b> ৳${data.total} (COD)

👤 <b>Customer:</b> ${data.customer?.name}
📞 <b>Phone:</b> <code>${data.customer?.phone}</code>
📍 <b>Address:</b> ${data.customer?.address} (${data.customer?.area || ""})
🕒 <b>Time:</b> ${timestamp}
      `.trim();

            await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    chat_id: chatId,
                    text: message,
                    parse_mode: "HTML",
                    reply_markup: {
                        inline_keyboard: [
                            [
                                {
                                    text: "✅ Confirm Order & Send Purchase",
                                    url: confirmUrl,
                                },
                            ],
                        ],
                    },
                }),
            }).catch((err) => console.error("Telegram notification error:", err));
        }

        return NextResponse.json({ success: true, orderId });
    } catch (error) {
        console.error("Order error:", error);
        return NextResponse.json({ success: false }, { status: 500 });
    }
}
