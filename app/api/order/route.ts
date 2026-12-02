import { NextResponse } from "next/server";
import crypto from "crypto";
import { validateOrderFields } from "@/lib/checkoutProtection";
import {
    sendTelegramErrorAlert,
    sendTelegramOrderNotification,
} from "@/lib/telegramOrder";

export async function POST(req: Request) {
    let customerName = "";
    let customerPhone = "";

    try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let data: Record<string, any>;
        try {
            const parsed = await req.json();
            if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
                return NextResponse.json(
                    { success: false, error: "Invalid request payload." },
                    { status: 400 }
                );
            }
            data = parsed;
        } catch {
            return NextResponse.json(
                { success: false, error: "Malformed JSON payload." },
                { status: 400 }
            );
        }

        // Silently drop bot submissions caught by the honeypot field
        if (typeof data.website_hp === "string" && data.website_hp.trim().length > 0) {
            return NextResponse.json({ success: true });
        }

        customerName = String(data.customer?.name || "").trim();
        customerPhone = String(data.customer?.phone || "").trim();

        const validation = validateOrderFields({
            phone: customerPhone,
            name: customerName,
            address: String(data.customer?.address || ""),
        });

        if (!validation.ok) {
            return NextResponse.json(
                { success: false, error: validation.error },
                { status: 400 }
            );
        }

        const cleanPhone = validation.cleanPhone;
        customerPhone = cleanPhone;
        const headers = req.headers;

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
        const rawEventId =
            typeof data.eventId === "string" && data.eventId.trim()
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
        const sourceUrl =
            (typeof data.sourceUrl === "string" && data.sourceUrl.trim()) ||
            headers.get("referer") ||
            "https://nusratpunjabi.com";

        await sendTelegramOrderNotification({
            orderNumber,
            orderId,
            productName,
            color: data.color || data.productColor,
            size: data.size,
            quantity: data.quantity,
            items: Array.isArray(data.items) ? data.items : undefined,
            deliveryCharge,
            totalAmount,
            customerName: String(data.customer?.name || "").trim(),
            cleanPhone,
            address: String(data.customer?.address || "").trim(),
            area: data.customer?.area,
            sourceUrl,
            clientIp: clientIp || undefined,
            clientUserAgent: clientUserAgent || undefined,
            fbp: typeof data.fbp === "string" ? data.fbp : undefined,
            fbc: typeof data.fbc === "string" ? data.fbc : undefined,
            externalId: typeof data.external_id === "string" ? data.external_id : undefined,
            timestamp,
        });

        return NextResponse.json({ success: true, orderId, order_number: orderNumber });
    } catch (error) {
        console.error("Order error:", error);
        const errMsg = error instanceof Error ? error.message : String(error);
        const alertText = [
            "⚠️ ORDER ERROR:",
            `Name: ${customerName || "Unknown"}`,
            `Phone: ${customerPhone || "Unknown"}`,
            `Error: ${errMsg}`,
        ].join("\n");
        await sendTelegramErrorAlert(alertText);
        return NextResponse.json({ success: false }, { status: 500 });
    }
}
