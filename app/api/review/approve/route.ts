import { NextResponse } from "next/server";
import { updateReviewModerationStatus } from "@/lib/supabaseAdmin";

function renderHtmlPage(params: {
    title: string;
    heading: string;
    message: string;
    isError?: boolean;
}) {
    const accent = params.isError ? "#dc2626" : "#B8860B";
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${params.title}</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: #FAF8F5;
      color: #121212;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .card {
      max-width: 420px;
      width: 100%;
      background: #ffffff;
      border: 1px solid rgba(18, 18, 18, 0.12);
      padding: 28px 24px;
      text-align: center;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.06);
    }
    .badge {
      display: inline-block;
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: ${accent};
      margin-bottom: 10px;
    }
    h1 {
      margin: 0 0 10px;
      font-size: 20px;
      line-height: 1.35;
    }
    p {
      margin: 0 0 22px;
      font-size: 14px;
      line-height: 1.5;
      color: rgba(18, 18, 18, 0.75);
    }
    a {
      display: inline-block;
      background: #121212;
      color: #ffffff;
      text-decoration: none;
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      padding: 12px 22px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">Nusrat Collection Moderation</div>
    <h1>${params.heading}</h1>
    <p>${params.message}</p>
    <a href="/reviews">View Reviews Page</a>
  </div>
</body>
</html>`;

    return new NextResponse(html, {
        status: params.isError ? 401 : 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
    });
}

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim() || "";
    const token = searchParams.get("token")?.trim() || "";
    const expectedSecret = process.env.REVIEW_APPROVE_SECRET;

    if (!expectedSecret || token !== expectedSecret) {
        return renderHtmlPage({
            title: "Unauthorized",
            heading: "Unauthorized",
            message: "Invalid or missing approval token.",
            isError: true,
        });
    }

    if (!id) {
        return new NextResponse(
            renderHtmlPage({
                title: "Missing Review ID",
                heading: "Missing Review ID",
                message: "No review ID was provided in the approval link.",
                isError: true,
            }).body,
            {
                status: 400,
                headers: { "Content-Type": "text/html; charset=utf-8" },
            }
        );
    }

    const updated = await updateReviewModerationStatus(id, {
        status: "approved",
    });

    if (!updated) {
        return new NextResponse(
            renderHtmlPage({
                title: "Approval Failed",
                heading: "Could Not Approve Review",
                message:
                    "Failed to update this review in Supabase. Please check your Supabase configuration.",
                isError: true,
            }).body,
            {
                status: 500,
                headers: { "Content-Type": "text/html; charset=utf-8" },
            }
        );
    }

    return renderHtmlPage({
        title: "Review Approved",
        heading: "✅ Review Approved & Published!",
        message: "This customer review is now live on the Nusrat Collection website.",
    });
}
