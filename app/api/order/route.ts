import { NextResponse } from "next/server";
import crypto from "crypto";
import { validateOrderFields } from "@/lib/checkoutProtection";

export async function POST(req: Request) {
    try {
        const data = await req.json();

        // Silently drop bot submissions caught by the honeypot field
        if (typeof data.website_hp === "string" && data.website_hp.trim().length > 0) {
            return NextResponse.json({ success: true });
        }

        const validation = validateOrderFields({
            phone: String(data.customer?.phone || ""),
            name: String(data.customer?.name || ""),
            address: String(data.customer?.address || ""),
        });

        if (!validation.ok) {
            return NextResponse.json(
                { success: false, error: validation.error },
                { status: 400 }
            );
        }

        const cleanPhone = validation.cleanPhone;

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
        const productAmount = Math.max(0, totalAmount - deliveryCharge);

        // Alert Telegram Bot with stateless Confirm / Reject inline buttons
        const botToken = process.env.TELEGRAM_BOT_TOKEN;
        const chatId = process.env.TELEGRAM_CHAT_ID;

        if (botToken && chatId) {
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

            const confirmCallbackData = `confirm|${orderNumber}|${productAmount}|${cleanPhone}`.slice(0, 64);
            const rejectCallbackData = `reject|${orderNumber}`.slice(0, 64);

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
                                    text: "✅ Confirm (Send Purchase)",
                                    callback_data: confirmCallbackData,
                                },
                                {
                                    text: "❌ Reject / Fake",
                                    callback_data: rejectCallbackData,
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
