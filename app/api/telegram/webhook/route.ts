import { NextResponse } from "next/server";
import crypto from "crypto";

function sha256(value: string): string {
    return crypto
        .createHash("sha256")
        .update(value.trim().toLowerCase())
        .digest("hex");
}

function normalizeBangladeshPhone(phone: string): string {
    let digits = phone.replace(/\D/g, "");
    if (digits.startsWith("00880")) {
        digits = digits.slice(2);
    }
    if (digits.startsWith("01") && digits.length === 11) {
        digits = "88" + digits;
    } else if (digits.startsWith("1") && digits.length === 10) {
        digits = "880" + digits;
    }
    return digits;
}

async function editTelegramMessage(
    botToken: string,
    chatId: number | string,
    messageId: number,
    text: string
) {
    await fetch(`https://api.telegram.org/bot${botToken}/editMessageText`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            chat_id: chatId,
            message_id: messageId,
            text,
            reply_markup: { inline_keyboard: [] },
        }),
    }).catch((err) => console.error("Telegram editMessageText error:", err));
}

export async function POST(req: Request) {
    try {
        const body = await req.json().catch(() => null);
        const callbackQuery = body?.callback_query;

        if (!callbackQuery) {
            return NextResponse.json({ ok: true });
        }

        const botToken = process.env.TELEGRAM_BOT_TOKEN;
        if (!botToken) {
            return NextResponse.json(
                { ok: false, error: "Missing TELEGRAM_BOT_TOKEN" },
                { status: 500 }
            );
        }

        const callbackQueryId: string = callbackQuery.id;
        const callbackData: string = callbackQuery.data || "";
        const message = callbackQuery.message;
        const chatId = message?.chat?.id;
        const messageId = message?.message_id;
        const originalText: string = message?.text || "";

        // Stop the Telegram inline button spinner immediately
        await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ callback_query_id: callbackQueryId }),
        }).catch((err) => console.error("Telegram answerCallbackQuery error:", err));

        const [action, orderId, amountStr, phone] = callbackData.split("|");

        if (action === "confirm" && orderId) {
            const pixelId =
                process.env.META_PIXEL_ID || process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID;
            const accessToken =
                process.env.META_CAPI_TOKEN ||
                process.env.META_CONVERSIONS_API_ACCESS_TOKEN;

            if (!pixelId || !accessToken) {
                console.error("Meta CAPI credentials missing in Telegram webhook.");
                return NextResponse.json(
                    { ok: false, error: "Missing Meta CAPI credentials" },
                    { status: 500 }
                );
            }

            const normalizedPhone = normalizeBangladeshPhone(phone || "");
            const userData: Record<string, string[]> = {
                country: [sha256("bd")],
            };
            if (normalizedPhone.length >= 11) {
                userData.ph = [sha256(normalizedPhone)];
            }

            const urlMatch = originalText.match(/https?:\/\/[^\s]+/);
            const eventSourceUrl = urlMatch ? urlMatch[0] : "https://nusratpunjabi.com";

            const capiPayload: Record<string, unknown> = {
                data: [
                    {
                        event_name: "Purchase",
                        event_time: Math.floor(Date.now() / 1000),
                        event_id: orderId,
                        action_source: "website",
                        event_source_url: eventSourceUrl,
                        user_data: userData,
                        custom_data: {
                            currency: "BDT",
                            value: Number(amountStr) || 0,
                            order_id: orderId,
                        },
                    },
                ],
            };

            if (process.env.META_TEST_EVENT_CODE) {
                capiPayload.test_event_code = process.env.META_TEST_EVENT_CODE;
            }

            const metaRes = await fetch(
                `https://graph.facebook.com/v21.0/${pixelId}/events?access_token=${accessToken}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(capiPayload),
                }
            );

            if (!metaRes.ok) {
                const errData = await metaRes.json().catch(() => ({}));
                console.error("Meta CAPI Purchase error:", errData);
            } else if (chatId && messageId) {
                await editTelegramMessage(
                    botToken,
                    chatId,
                    messageId,
                    `${originalText}\n\n✅ CONFIRMED & SENT TO META CAPI`
                );
            }
        } else if (action === "reject" && orderId) {
            if (chatId && messageId) {
                await editTelegramMessage(
                    botToken,
                    chatId,
                    messageId,
                    `${originalText}\n\n❌ REJECTED (NOT SENT TO META)`
                );
            }
        }

        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error("Telegram webhook error:", error);
        return NextResponse.json({ ok: false }, { status: 500 });
    }
}
