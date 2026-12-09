import { NextResponse } from "next/server";
import {
    checkVerifiedOrder,
    fetchApprovedReviews,
    insertPendingReview,
    uploadReviewPhoto,
} from "@/lib/supabaseAdmin";

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}

async function sendReviewTelegramAlert(params: {
    reviewId: string;
    rating: number;
    name: string;
    product: string;
    size: string;
    contact: string;
    title: string;
    comment: string;
    photoUrl: string | null;
    isVerified: boolean;
}) {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (!botToken || !chatId) return;

    const stars = "★".repeat(params.rating) + "☆".repeat(Math.max(0, 5 - params.rating));
    const productLine = params.product
        ? `${escapeHtml(params.product)}${params.size ? ` (Size ${escapeHtml(params.size)})` : ""}`
        : params.size
            ? `Size ${escapeHtml(params.size)}`
            : "General";

    const lines = [
        "⭐ <b>NEW CUSTOMER REVIEW (PENDING)</b>",
        "━━━━━━━━━━━━━━━━━━━━",
        `🌟 <b>Rating:</b> ${stars} (${params.rating}/5)`,
        `👤 <b>Name:</b> ${escapeHtml(params.name)}`,
        `📦 <b>Product:</b> ${productLine}`,
        `📞 <b>Phone / Order ID:</b> <code>${escapeHtml(params.contact)}</code>`,
        `🛡️ <b>Order Match:</b> ${params.isVerified ? "✅ Verified Buyer" : "⏳ Unverified (manual check)"}`,
    ];

    if (params.title) {
        lines.push(`📝 <b>Title:</b> ${escapeHtml(params.title)}`);
    }
    lines.push(`💬 <b>Review:</b> ${escapeHtml(params.comment.slice(0, 800))}`);
    if (params.photoUrl) {
        lines.push(`📸 <b>Photo:</b> ${escapeHtml(params.photoUrl)}`);
    }

    const approveSecret = process.env.REVIEW_APPROVE_SECRET;
    const siteUrl = (
        process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
    ).replace(/\/+$/, "");
    if (approveSecret) {
        const approveUrl = `${siteUrl}/api/review/approve?id=${encodeURIComponent(params.reviewId)}&token=${encodeURIComponent(approveSecret)}`;
        lines.push(
            `\n🔗 <a href="${escapeHtml(approveUrl)}">✅ Approve &amp; Publish Review</a>`
        );
    }

    const inlineRow = params.isVerified
        ? [
              { text: "✅ Approve Review", callback_data: `approve_review|${params.reviewId}` },
              { text: "❌ Reject", callback_data: `reject_review|${params.reviewId}` },
          ]
        : [
              { text: "✅ Approve", callback_data: `approve_review|${params.reviewId}` },
              {
                  text: "✅ Approve + Verify",
                  callback_data: `approve_review_verified|${params.reviewId}`,
              },
              { text: "❌ Reject", callback_data: `reject_review|${params.reviewId}` },
          ];

    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            chat_id: chatId,
            text: lines.join("\n"),
            parse_mode: "HTML",
            link_preview_options: { is_disabled: true },
            reply_markup: {
                inline_keyboard: [inlineRow],
            },
        }),
    }).catch((err) => console.error("Telegram review alert error:", err));
}

export async function GET() {
    try {
        const rows = await fetchApprovedReviews();
        const reviews = rows.map((row) => ({
            id: row.id,
            name: row.name,
            date: new Date(row.created_at).toLocaleDateString("en-US", {
                month: "long",
                day: "2-digit",
                year: "numeric",
            }),
            rating: row.rating,
            title: row.title || "",
            product: row.product || undefined,
            size: row.size || undefined,
            comment: row.comment,
            photoUrl: row.photo_url || undefined,
            verified: Boolean(row.is_verified),
        }));
        return NextResponse.json({ reviews });
    } catch (error) {
        console.error("GET /api/review error:", error);
        return NextResponse.json({ reviews: [] });
    }
}

export async function POST(request: Request) {
    try {
        const contentType = request.headers.get("content-type") || "";
        let name = "";
        let contact = "";
        let rating = 5;
        let title = "";
        let product = "";
        let size = "";
        let comment = "";
        let photoFile: File | null = null;

        if (contentType.includes("multipart/form-data")) {
            const formData = await request.formData();
            name = String(formData.get("name") || "").trim();
            contact = String(formData.get("contact") || formData.get("email") || "").trim();
            rating = Math.min(5, Math.max(1, Number(formData.get("rating") || 5)));
            title = String(formData.get("title") || "").trim();
            product = String(formData.get("product") || "").trim();
            size = String(formData.get("size") || "").trim();
            comment = String(formData.get("comment") || "").trim();
            const maybeFile = formData.get("photo");
            if (maybeFile instanceof File && maybeFile.size > 0) {
                photoFile = maybeFile;
            }
        } else {
            const body = await request.json();
            name = String(body.name || "").trim();
            contact = String(body.contact || body.email || "").trim();
            rating = Math.min(5, Math.max(1, Number(body.rating || 5)));
            title = String(body.title || "").trim();
            product = String(body.product || "").trim();
            size = String(body.size || "").trim();
            comment = String(body.comment || "").trim();
        }

        if (!name || !contact || !comment) {
            return NextResponse.json(
                { success: false, message: "Name, phone/Order ID, and review comment are required." },
                { status: 400 }
            );
        }

        let photoUrl: string | null = null;
        if (photoFile) {
            photoUrl = await uploadReviewPhoto(photoFile);
        }

        const verification = await checkVerifiedOrder(contact);
        const resolvedProduct = product || verification.product || "";
        const resolvedSize = size || verification.size || "";

        const inserted = await insertPendingReview({
            name,
            contact_or_order: contact,
            rating,
            title: title || null,
            product: resolvedProduct || null,
            size: resolvedSize || null,
            comment,
            photo_url: photoUrl,
            is_verified: verification.isVerified,
        });

        const reviewId = inserted?.id || `rev-${Date.now()}`;

        const webhookUrl =
            process.env.APPS_SCRIPT_URL || process.env.NEWSLETTER_WEBHOOK_URL;
        if (webhookUrl) {
            await fetch(webhookUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    type: "review",
                    date: new Date().toLocaleDateString("en-US"),
                    name,
                    contact,
                    rating,
                    product: resolvedProduct || "General",
                    size: resolvedSize || "",
                    title,
                    comment,
                    photoUrl: photoUrl || "",
                    status: "Pending",
                }),
            }).catch((err) => console.error("Review webhook forwarding error:", err));
        }

        await sendReviewTelegramAlert({
            reviewId,
            rating,
            name,
            product: resolvedProduct,
            size: resolvedSize,
            contact,
            title,
            comment,
            photoUrl,
            isVerified: verification.isVerified,
        });

        return NextResponse.json({
            success: true,
            reviewId,
            status: "pending",
            isVerified: verification.isVerified,
        });
    } catch (error) {
        console.error("Review submission error:", error);
        const message =
            error instanceof Error ? error.message : "Failed to submit review";
        return NextResponse.json(
            { success: false, message },
            { status: 500 }
        );
    }
}
