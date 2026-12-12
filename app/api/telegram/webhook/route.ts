import { NextResponse } from "next/server";
import crypto from "crypto";
import type { TelegramMetaRefPayload } from "@/lib/telegramOrder";
import { updateReviewModerationStatus } from "@/lib/supabaseAdmin";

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

function extractMetaRef(text: string): {
    meta: TelegramMetaRefPayload;
    cleanText: string;
} {
    const match = text.match(/\n?🧾\s*ref:([A-Za-z0-9_-]+)/);
    if (!match) {
        return { meta: {}, cleanText: text };
    }

    const cleanText = text.replace(match[0], "").trimEnd();
    try {
        const decoded = Buffer.from(match[1], "base64url").toString("utf8");
        const parsed = JSON.parse(decoded) as TelegramMetaRefPayload;
        return { meta: parsed || {}, cleanText };
    } catch {
        return { meta: {}, cleanText };
    }
}

async function answerCallback(
    botToken: string,
    callbackQueryId: string,
    text?: string,
    showAlert = false
) {
    try {
        const res = await fetch(
            `https://api.telegram.org/bot${botToken}/answerCallbackQuery`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    callback_query_id: callbackQueryId,
                    ...(text
                        ? { text: text.slice(0, 195), show_alert: showAlert }
                        : {}),
                }),
            }
        );
        if (!res.ok) {
            console.error("Telegram answerCallbackQuery HTTP error:", res.status);
        }
    } catch (err) {
        console.error("Telegram answerCallbackQuery error:", err);
    }
}

async function editTelegramMessage(
    botToken: string,
    chatId: number | string,
    messageId: number,
    text: string
) {
    try {
        const res = await fetch(
            `https://api.telegram.org/bot${botToken}/editMessageText`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    chat_id: chatId,
                    message_id: messageId,
                    text,
                    link_preview_options: { is_disabled: true },
                    reply_markup: { inline_keyboard: [] },
                }),
            }
        );
        if (!res.ok) {
            console.error("Telegram editMessageText HTTP error:", res.status);
        }
    } catch (err) {
        console.error("Telegram editMessageText error:", err);
    }
}

export async function POST(req: Request) {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    let callbackQueryId: string | undefined;

    try {
        const body = await req.json().catch(() => null);
        const callbackQuery = body?.callback_query;

        if (!callbackQuery) {
            return NextResponse.json({ ok: true });
        }

        if (!botToken) {
            console.error("Missing TELEGRAM_BOT_TOKEN in Telegram webhook.");
            return NextResponse.json({ ok: true });
        }

        callbackQueryId = callbackQuery.id;
        const callbackData: string = callbackQuery.data || "";
        const message = callbackQuery.message;
        const chatId = message?.chat?.id;
        const messageId = message?.message_id;
        const originalText: string = message?.text || "";
        const { meta, cleanText } = extractMetaRef(originalText);

        const [action, orderId, amountStr, phone] = callbackData.split("|");

        if (action === "confirm" && orderId) {
            const pixelId = process.env.NEXT_PUBLIC_FACEBOOK_PIXEL_ID;
            const accessToken = process.env.META_CONVERSIONS_API_ACCESS_TOKEN;

            if (!pixelId || !accessToken) {
                console.error(
                    "Missing NEXT_PUBLIC_FACEBOOK_PIXEL_ID or META_CONVERSIONS_API_ACCESS_TOKEN."
                );
                if (callbackQueryId) {
                    await answerCallback(
                        botToken,
                        callbackQueryId,
                        "Meta CAPI error: Missing NEXT_PUBLIC_FACEBOOK_PIXEL_ID or META_CONVERSIONS_API_ACCESS_TOKEN.",
                        true
                    );
                }
                return NextResponse.json({ ok: true });
            }

            const normalizedPhone = normalizeBangladeshPhone(phone || "");
            const userData: Record<string, string | string[]> = {
                country: [sha256("bd")],
            };
            if (normalizedPhone.length >= 11) {
                userData.ph = [sha256(normalizedPhone)];
            }
            if (meta.fn) {
                userData.fn = [sha256(meta.fn)];
            }
            if (meta.ln) {
                userData.ln = [sha256(meta.ln)];
            }
            if (meta.ct) {
                userData.ct = [sha256(meta.ct)];
            }
            if (meta.ext) {
                userData.external_id = [sha256(meta.ext)];
            }
            if (meta.ip) {
                userData.client_ip_address = meta.ip;
            }
            if (meta.ua) {
                userData.client_user_agent = meta.ua;
            }
            if (meta.fbp) {
                userData.fbp = meta.fbp;
            }
            if (meta.fbc) {
                userData.fbc = meta.fbc;
            }

            const urlMatch = cleanText.match(/https?:\/\/[^\s]+/);
            const eventSourceUrl =
                meta.url || urlMatch?.[0] || "https://nusratpunjabi.com";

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
                const errMsg =
                    errData?.error?.message || `Meta CAPI HTTP ${metaRes.status}`;
                console.error("Meta CAPI Purchase error:", errData);
                if (callbackQueryId) {
                    await answerCallback(
                        botToken,
                        callbackQueryId,
                        `Meta CAPI Error: ${errMsg}`,
                        true
                    );
                }
            } else {
                if (callbackQueryId) {
                    await answerCallback(
                        botToken,
                        callbackQueryId,
                        "✅ Confirmed & sent to Meta CAPI"
                    );
                }
                if (chatId && messageId) {
                    await editTelegramMessage(
                        botToken,
                        chatId,
                        messageId,
                        `${cleanText}\n\n✅ CONFIRMED & SENT TO META CAPI`
                    );
                }
            }
        } else if (action === "reject" && orderId) {
            if (callbackQueryId) {
                await answerCallback(botToken, callbackQueryId, "❌ Order rejected");
            }
            if (chatId && messageId) {
                await editTelegramMessage(
                    botToken,
                    chatId,
                    messageId,
                    `${cleanText}\n\n❌ REJECTED (NOT SENT TO META)`
                );
            }
        } else if (
            (action === "approve_review" ||
                action === "approve_review_verified" ||
                action === "reject_review") &&
            orderId
        ) {
            const isReject = action === "reject_review";
            const isVerified = action === "approve_review_verified";
            const ok = await updateReviewModerationStatus(orderId, {
                status: isReject ? "rejected" : "approved",
                ...(isVerified ? { is_verified: true } : {}),
            });

            if (!ok) {
                if (callbackQueryId) {
                    await answerCallback(
                        botToken,
                        callbackQueryId,
                        "Failed to update review status in Supabase.",
                        true
                    );
                }
            } else {
                const statusLabel = isReject
                    ? "❌ REVIEW REJECTED"
                    : isVerified
                        ? "✅ REVIEW APPROVED & VERIFIED"
                        : "✅ REVIEW APPROVED";
                if (callbackQueryId) {
                    await answerCallback(botToken, callbackQueryId, statusLabel);
                }
                if (chatId && messageId) {
                    await editTelegramMessage(
                        botToken,
                        chatId,
                        messageId,
                        `${cleanText}\n\n${statusLabel}`
                    );
                }
            }
        } else if (callbackQueryId) {
            await answerCallback(botToken, callbackQueryId);
        }

        return NextResponse.json({ ok: true });
    } catch (error) {
        console.error("Telegram webhook error:", error);
        if (botToken && callbackQueryId) {
            const msg = error instanceof Error ? error.message : "Unknown server error";
            await answerCallback(botToken, callbackQueryId, `Error: ${msg}`, true);
        }
        return NextResponse.json({ ok: true });
    }
}
