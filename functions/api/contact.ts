interface Env {
  RESEND_API_KEY?: string;
  CONTACT_TO_EMAIL?: string;
  CONTACT_FROM_EMAIL?: string;
}

type ContactPayload = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  company?: unknown;
  message?: unknown;
  projectDetails?: unknown;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function asTrimmedString(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function onRequestPost(context: {
  request: Request;
  env: Env;
}): Promise<Response> {
  const { request, env } = context;

  let payload: ContactPayload;
  try {
    payload = (await request.json()) as ContactPayload;
  } catch {
    return json({ success: false, error: "Invalid JSON body." }, 400);
  }

  const name = asTrimmedString(payload.name, 120);
  const email = asTrimmedString(payload.email, 200);
  const phone = asTrimmedString(payload.phone, 40);
  const company = asTrimmedString(payload.company, 160);
  const projectDetails = asTrimmedString(
    payload.projectDetails ?? payload.message,
    5000
  );

  if (!name || !email || !projectDetails) {
    return json(
      { success: false, error: "Name, email, and project details are required." },
      400
    );
  }

  if (!EMAIL_PATTERN.test(email)) {
    return json({ success: false, error: "Please provide a valid email address." }, 400);
  }

  const apiKey = env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return json(
      {
        success: false,
        error: "Email delivery is not configured. Set RESEND_API_KEY.",
      },
      503
    );
  }

  const toEmail = env.CONTACT_TO_EMAIL?.trim() || "hello-pabsolutions@outlook.com";
  const fromEmail =
    env.CONTACT_FROM_EMAIL?.trim() || "PAB Solutions <noreply@pabsolutions.co.uk>";

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
      <h2 style="color: #3b82f6; border-bottom: 2px solid #3b82f6; padding-bottom: 10px;">New Project Inquiry</h2>
      <div style="margin: 20px 0;">
        <p><strong>Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>Email:</strong> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a></p>
        <p><strong>Phone:</strong> ${phone ? escapeHtml(phone) : "N/A"}</p>
        <p><strong>Company:</strong> ${company ? escapeHtml(company) : "N/A"}</p>
      </div>
      <div style="background: #f9fafb; padding: 15px; border-radius: 5px; margin-top: 20px;">
        <h3 style="margin-top: 0; font-size: 16px;">Project Details:</h3>
        <p style="white-space: pre-wrap; color: #4b5563;">${escapeHtml(projectDetails)}</p>
      </div>
      <p style="font-size: 12px; color: #9ca3af; margin-top: 30px; text-align: center;">
        Sent from PAB Solutions Website
      </p>
    </div>
  `;

  const text = [
    "New Contact Form Submission",
    "",
    `Name: ${name}`,
    `Email: ${email}`,
    `Phone: ${phone || "N/A"}`,
    `Company: ${company || "N/A"}`,
    "",
    "Project Details:",
    projectDetails,
  ].join("\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `New Project Inquiry from ${name}`,
        html,
        text,
        reply_to: email,
      }),
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("[contact] Resend API error:", response.status, detail);
      return json({ success: false, error: "Failed to send message." }, 502);
    }

    return json({ success: true });
  } catch (error) {
    console.error("[contact] Resend request failed:", error);
    return json({ success: false, error: "Failed to send message." }, 502);
  }
}

export async function onRequestOptions(): Promise<Response> {
  return new Response(null, {
    status: 204,
    headers: {
      Allow: "POST, OPTIONS",
    },
  });
}
