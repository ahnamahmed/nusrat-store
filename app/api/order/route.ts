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

        const orderNumber =
            (typeof data.order_number === "string" && data.order_number.trim()) ||
            `NP-${crypto.randomInt(1000, 10000)}`;
        const rawEventId = typeof data.eventId === "string" && data.eventId.trim()
            ? data.eventId.trim()
            : orderNumber;
        const orderId = rawEventId.startsWith("order_")
            ? rawEventId.slice("order_".length)
            : rawEventId;

        const productName = data.productName || data.productFullName || "Order";
        const isCollection03 = data.collection === "embroidery-collection-03";
        const deliveryCharge = isCollection03
            ? 0
            : Number(data.deliveryCharge ?? data.delivery_charge ?? 0);
        const totalAmount = Number(data.total ?? data.total_amount ?? 0);
        const firstName = data.customer?.name?.trim().split(/\s+/)[0] || "";
        const district = data.customer?.district || data.customer?.area || "";
        const sourceUrl =
            (typeof data.sourceUrl === "string" && data.sourceUrl) ||
            headers.get("referer") ||
            "https://nusratpunjabi.com";

        const contentIds = Array.isArray(data.items) && data.items.length > 0
            ? Array.from(
                new Set(
                    (data.items as Array<{ slug?: string }>)
                        .map((item) => item.slug?.trim())
                        .filter((slug): slug is string => Boolean(slug))
                )
            )
            : typeof data.productSlug === "string" && data.productSlug.trim()
                ? [data.productSlug.trim()]
                : undefined;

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
                    amount: totalAmount,
                    contentIds: contentIds && contentIds.length > 0 ? contentIds : undefined,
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

            const hasMultiItems = Array.isArray(data.items) && data.items.length > 0;
            const itemsSummary = hasMultiItems
                ? (data.items as Array<{ title?: string; size?: string; qty?: number; price?: number }>)
                    .map(
                        (item) =>
                            `• ${item.title || "Item"} — Size: ${item.size || "-"} × ${item.qty || 1} (৳${(Number(item.price) || 0) * (Number(item.qty) || 1)})`
                    )
                    .join("\n")
                : `📦 <b>Item:</b> ${productName}\n🎨 <b>Color:</b> ${data.color || data.productColor || "Standard"}\n📏 <b>Size:</b> ${data.size} ${data.quantity ? `(${data.quantity} pcs)` : ""}`;

            const message = `
🛍️ <b>NEW ${hasMultiItems ? "CART" : "LANDING PAGE"} ORDER!</b>
━━━━━━━━━━━━━━━━━━━━
🆔 <b>Order ID:</b> <code>${orderNumber}</code> (${orderId})
${itemsSummary}
🚚 <b>Delivery:</b> ${deliveryCharge === 0 ? "ফ্রি (৳0)" : `৳${deliveryCharge}`}
💵 <b>Total:</b> ৳${totalAmount} (COD)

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

        return NextResponse.json({ success: true, orderId, order_number: orderNumber });
    } catch (error) {
        console.error("Order error:", error);
        return NextResponse.json({ success: false }, { status: 500 });
    }
}
