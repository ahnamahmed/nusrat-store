import { NextResponse } from "next/server";
import { sendMetaCapiEvent } from "@/lib/metaCapi";
import { verifyOrderConfirmationToken } from "@/lib/orderToken";

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function renderHtmlPage(options: {
    title: string;
    heading: string;
    message: string;
    details?: string[];
    isError?: boolean;
}) {
    const accent = options.isError ? "#dc2626" : "#16a34a";
    const bgTint = options.isError ? "#fef2f2" : "#f0fdf4";
    const detailsHtml = options.details?.length
        ? `<div class="details">${options.details.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}</div>`
        : "";

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(options.title)}</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #f8fafc;
      color: #0f172a;
    }
    .card {
      width: 100%;
      max-width: 420px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 14px;
      padding: 28px 24px;
      box-shadow: 0 10px 25px rgba(15, 23, 42, 0.06);
      text-align: center;
    }
    .badge {
      display: inline-block;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      color: ${accent};
      background: ${bgTint};
      margin-bottom: 14px;
    }
    h1 {
      margin: 0 0 10px;
      font-size: 20px;
      line-height: 1.35;
    }
    p {
      margin: 0;
      font-size: 14px;
      line-height: 1.5;
      color: #475569;
    }
    .details {
      margin-top: 18px;
      padding-top: 14px;
      border-top: 1px solid #e2e8f0;
      text-align: left;
    }
    .details p {
      margin-bottom: 6px;
      font-size: 13px;
      color: #334155;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${options.isError ? "Confirmation Failed" : "Meta CAPI Purchase"}</div>
    <h1>${escapeHtml(options.heading)}</h1>
    <p>${escapeHtml(options.message)}</p>
    ${detailsHtml}
  </div>
</body>
</html>`;

    return new NextResponse(html, {
        status: options.isError ? 400 : 200,
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store",
        },
    });
}

export async function GET(req: Request) {
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
        return renderHtmlPage({
            title: "Configuration Error",
            heading: "Server Configuration Missing",
            message: "TELEGRAM_BOT_TOKEN is not configured on the server.",
            isError: true,
        });
    }

    const { searchParams } = new URL(req.url);
    const token = searchParams.get("token");

    if (!token) {
        return renderHtmlPage({
            title: "Invalid Request",
            heading: "Missing Confirmation Token",
            message: "No confirmation token was provided in the link.",
            isError: true,
        });
    }

    const payload = verifyOrderConfirmationToken(token, botToken);
    if (!payload) {
        return renderHtmlPage({
            title: "Invalid Token",
            heading: "Invalid or Tampered Confirmation Link",
            message: "This confirmation link could not be verified.",
            isError: true,
        });
    }

    const eventId =
        payload.orderId.startsWith("order_") || payload.orderId.startsWith("NP-")
            ? payload.orderId
            : `order_${payload.orderId}`;
    const resolvedContentIds =
        Array.isArray(payload.contentIds) && payload.contentIds.length > 0
            ? payload.contentIds
            : payload.productSlug
                ? [payload.productSlug]
                : undefined;

    const capiResult = await sendMetaCapiEvent({
        eventName: "Purchase",
        eventId,
        sourceUrl: payload.sourceUrl || "https://nusratpunjabi.com",
        clientIp: payload.ip,
        clientUserAgent: payload.ua,
        fbp: payload.fbp,
        fbc: payload.fbc,
        customer: {
            phone: payload.phone,
            name: payload.firstName,
            city: payload.district,
            country: "bd",
        },
        customData: {
            currency: "BDT",
            value: Number(payload.amount) || 0,
            ...(resolvedContentIds ? { content_ids: resolvedContentIds } : {}),
            content_type: "product",
        },
    });

    if (!capiResult.success) {
        return renderHtmlPage({
            title: "Meta CAPI Error",
            heading: "Failed to Send Meta Purchase Event",
            message: "The token was valid, but Meta Conversions API returned an error. Check server logs for details.",
            details: [`Order ID: ${payload.orderId}`, `Event ID: ${eventId}`],
            isError: true,
        });
    }

    return renderHtmlPage({
        title: "Order Confirmed",
        heading: "✅ Order Confirmed & Meta Purchase Event Sent",
        message: "Server-side Purchase conversion has been delivered to Meta. Tapping this button again will automatically deduplicate using the same event ID.",
        details: [
            `Order ID: ${payload.orderId}`,
            `Event ID: ${eventId}`,
            `Amount: ৳${Number(payload.amount) || 0} BDT`,
            ...(payload.firstName ? [`Customer: ${payload.firstName}`] : []),
            ...(payload.district ? [`District/Area: ${payload.district}`] : []),
        ],
    });
}
