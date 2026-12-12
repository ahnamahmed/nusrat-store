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
    clientIp?: string;
    clientUserAgent?: string;
    fbp?: string;
    fbc?: string;
    externalId?: string;
    timestamp: string;
}

export interface TelegramMetaRefPayload {
    fn?: string;
    ln?: string;
    ct?: string;
    ip?: string;
    ua?: string;
    fbp?: string;
    fbc?: string;
    ext?: string;
    url?: string;
}

const MAX_TELEGRAM_TEXT_LENGTH = 3900;

function parseCleanSourceUrl(rawUrl?: string): {
    cleanUrl?: string;
    isMetaAd: boolean;
} {
    if (!rawUrl) return { cleanUrl: undefined, isMetaAd: false };
    try {
        const parsed = new URL(rawUrl);
        const hasFbclid = parsed.searchParams.has("fbclid");
        const utmSource = parsed.searchParams.get("utm_source")?.toLowerCase();
        const isMetaAd =
            hasFbclid ||
            utmSource === "fb" ||
            utmSource === "facebook" ||
            utmSource === "ig";
        return {
            cleanUrl: `${parsed.origin}${parsed.pathname}`,
            isMetaAd,
        };
    } catch {
        const isMetaAd =
            rawUrl.includes("fbclid=") || rawUrl.includes("utm_source=fb");
        return {
            cleanUrl: rawUrl.split("?")[0],
            isMetaAd,
        };
    }
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

function encodeMetaRef(meta: TelegramMetaRefPayload): string | null {
    const compact = Object.fromEntries(
        Object.entries(meta).filter(([, value]) => Boolean(value && String(value).trim()))
    );
    if (Object.keys(compact).length === 0) return null;
    return Buffer.from(JSON.stringify(compact), "utf8").toString("base64url");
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
                    `• ${escapeHtml(item.title || "Item")} — Size: ${escapeHtml(String(item.size || "-"))} × ${item.qty || 1} (৳${(Number(item.price) || 0) * (Number(item.qty) || 1)})`
            )
            .join("\n")
        : `📦 <b>Item:</b> ${escapeHtml(params.productName)}\n🎨 <b>Color:</b> ${escapeHtml(params.color || "Standard")}\n📏 <b>Size:</b> ${escapeHtml(String(params.size ?? "-"))} ${params.quantity ? `(${params.quantity} pcs)` : ""}`;

    const productAmount = Math.max(0, params.totalAmount - params.deliveryCharge);
    const { cleanUrl, isMetaAd } = parseCleanSourceUrl(params.sourceUrl);
    const sourceLine = cleanUrl
        ? `\n🔗 <b>URL:</b> ${escapeHtml(cleanUrl)}${isMetaAd ? " (Meta Ad)" : ""}`
        : "";

    const nameParts = params.customerName.trim().split(/\s+/).filter(Boolean);
    const firstName = nameParts[0] || undefined;
    const lastName =
        nameParts.length > 1 ? nameParts[nameParts.length - 1] : undefined;
    const city =
        params.area?.toLowerCase().includes("inside")
            ? "dhaka"
            : params.area || undefined;

    const encodedMeta = encodeMetaRef({
        fn: firstName,
        ln: lastName,
        ct: city,
        ip: params.clientIp,
        ua: params.clientUserAgent ? params.clientUserAgent.slice(0, 200) : undefined,
        fbp: params.fbp,
        fbc: params.fbc,
        ext: params.externalId,
        url: cleanUrl,
    });
    const metaRefLine = encodedMeta
        ? `\n<tg-spoiler>🧾 <code>ref:${encodedMeta}</code></tg-spoiler>`
        : "";

    const bodyText = `
🛍️ <b>NEW ${hasMultiItems ? "CART" : "LANDING PAGE"} ORDER!</b>
━━━━━━━━━━━━━━━━━━━━
🆔 <b>Order ID:</b> <code>${escapeHtml(params.orderNumber)}</code> (${escapeHtml(params.orderId)})
${itemsSummary}
🚚 <b>Delivery:</b> ${params.deliveryCharge === 0 ? "ফ্রি (৳0)" : `৳${params.deliveryCharge}`}
💵 <b>Total:</b> ৳${params.totalAmount} (COD)

👤 <b>Customer:</b> ${escapeHtml(params.customerName)}
📞 <b>Phone:</b> <code>${escapeHtml(params.cleanPhone)}</code>
📍 <b>Address:</b> ${escapeHtml(params.address)} (${escapeHtml(params.area || "")})
🕒 <b>Time:</b> ${escapeHtml(params.timestamp)}${sourceLine}
  `.trim();

    let finalMessage = `${bodyText}${metaRefLine}`;
    if (finalMessage.length > MAX_TELEGRAM_TEXT_LENGTH) {
        const allowedBodyLen = Math.max(
            0,
            MAX_TELEGRAM_TEXT_LENGTH - metaRefLine.length - 3
        );
        finalMessage = `${bodyText.slice(0, allowedBodyLen)}...${metaRefLine}`;
    }

    const confirmCallbackData =
        `confirm|${params.orderNumber}|${productAmount}|${params.cleanPhone}`.slice(0, 64);
    const rejectCallbackData = `reject|${params.orderNumber}`.slice(0, 64);

    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            chat_id: chatId,
            text: finalMessage,
            parse_mode: "HTML",
            link_preview_options: { is_disabled: true },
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
    });

    if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        throw new Error(
            `Telegram sendMessage failed (${res.status}): ${errBody.slice(0, 300)}`
        );
    }
}

export async function sendTelegramErrorAlert(message: string): Promise<void> {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!botToken || !chatId) return;

    try {
        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                chat_id: chatId,
                text: message.slice(0, 3900),
                link_preview_options: { is_disabled: true },
            }),
        });
    } catch (alertErr) {
        console.error("Telegram fallback error alert failed:", alertErr);
    }
}
