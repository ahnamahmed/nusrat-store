// lib/telegramOrder.ts

export interface TelegramOrderItem {
    title?: string;
    size?: string;
    qty?: number;
    price?: number;
}

export interface SendTelegramOrderParams {
    orderNumber: string;
    orderId: string;
    productName: string;
    color?: string;
    size?: string | number;
    quantity?: number;
    items?: TelegramOrderItem[];
    deliveryCharge: number;
    totalAmount: number;
    customerName: string;
    cleanPhone: string;
    address: string;
    area?: string;
    sourceUrl?: string;
    timestamp: string;
}

export async function sendTelegramOrderNotification(
    params: SendTelegramOrderParams
): Promise<void> {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!botToken || !chatId) return;

    const hasMultiItems = Array.isArray(params.items) && params.items.length > 0;
    const itemsSummary = hasMultiItems
        ? params.items!
            .map(
                (item) =>
                    `• ${item.title || "Item"} — Size: ${item.size || "-"} × ${item.qty || 1} (৳${(Number(item.price) || 0) * (Number(item.qty) || 1)})`
            )
            .join("\n")
        : `📦 <b>Item:</b> ${params.productName}\n🎨 <b>Color:</b> ${params.color || "Standard"}\n📏 <b>Size:</b> ${params.size ?? "-"} ${params.quantity ? `(${params.quantity} pcs)` : ""}`;

    const productAmount = Math.max(0, params.totalAmount - params.deliveryCharge);
    const sourceLine = params.sourceUrl ? `\n🔗 <b>URL:</b> ${params.sourceUrl}` : "";

    const message = `
🛍️ <b>NEW ${hasMultiItems ? "CART" : "LANDING PAGE"} ORDER!</b>
━━━━━━━━━━━━━━━━━━━━
🆔 <b>Order ID:</b> <code>${params.orderNumber}</code> (${params.orderId})
${itemsSummary}
🚚 <b>Delivery:</b> ${params.deliveryCharge === 0 ? "ফ্রি (৳0)" : `৳${params.deliveryCharge}`}
💵 <b>Total:</b> ৳${params.totalAmount} (COD)

👤 <b>Customer:</b> ${params.customerName}
📞 <b>Phone:</b> <code>${params.cleanPhone}</code>
📍 <b>Address:</b> ${params.address} (${params.area || ""})
🕒 <b>Time:</b> ${params.timestamp}${sourceLine}
  `.trim();

    const confirmCallbackData =
        `confirm|${params.orderNumber}|${productAmount}|${params.cleanPhone}`.slice(0, 64);
    const rejectCallbackData = `reject|${params.orderNumber}`.slice(0, 64);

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
