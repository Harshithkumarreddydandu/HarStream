import nodemailer from "nodemailer";

const APP_NAME = process.env.APP_NAME || "HarStream";
const APP_URL = process.env.APP_URL || "http://localhost:5173";
const SMTP_HOST = process.env.EMAIL_HOST || process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = Number(process.env.EMAIL_PORT || process.env.SMTP_PORT || 587);
const SMTP_SECURE = (process.env.EMAIL_SECURE || process.env.SMTP_SECURE || "false") === "true";
const SMTP_REQUIRE_TLS = (process.env.SMTP_REQUIRE_TLS ?? String(process.env.NODE_ENV === "production")) === "true";
const SMTP_USER = process.env.EMAIL_USER || process.env.SMTP_USER || process.env.GMAIL_USER;
const SMTP_PASSWORD = process.env.EMAIL_PASSWORD || process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD;
const FROM_EMAIL = process.env.EMAIL_FROM || process.env.GMAIL_USER || SMTP_USER || "noreply@example.com";
const localMailbox = process.env.NODE_ENV === "development" && ["localhost", "127.0.0.1", "::1"].includes(SMTP_HOST);
const mailboxUrl = localMailbox && /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/?$/.test(process.env.SMTP_PREVIEW_URL || "")
  ? process.env.SMTP_PREVIEW_URL : null;

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[character]);

export async function sendOtpEmail(email, otp, mode = "login", user = {}) {
  if (process.env.NODE_ENV === "test") {
    return { success: true, previewUrl: null };
  }

  let transporter;

  if (!localMailbox && (!SMTP_USER || !SMTP_PASSWORD)) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP credentials are required to deliver email in production.");
    }
    const testAccount = await nodemailer.createTestAccount();
    transporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
    console.info(`📧 Using Ethereal test mailer for ${APP_NAME}. Preview URL: https://ethereal.email/`);
  } else {
    transporter = nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      requireTLS: !SMTP_SECURE && SMTP_REQUIRE_TLS,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      ...(SMTP_USER && SMTP_PASSWORD && { auth: {
        user: SMTP_USER,
        pass: SMTP_PASSWORD,
      } }),
    });
  }

  const modeDetails = {
    signup: {
      title: `Verify your email for ${APP_NAME}`,
      heading: "Your verification code is:",
      actionText: "complete your account signup",
      subtitle: `Use the code below to verify your email and finish creating your ${APP_NAME} account.`
    },
    login: {
      title: `Sign in to ${APP_NAME}`,
      heading: "Your verification code is:",
      actionText: "securely sign in",
      subtitle: `Use the code below to verify your identity and continue signing in to ${APP_NAME}.`
    },
    reset: {
      title: `Reset your ${APP_NAME} password`,
      heading: "Your reset code is:",
      actionText: "reset your password",
      subtitle: `Use the code below to continue resetting your password for ${APP_NAME}.`
    }
  };

  const details = modeDetails[mode] || modeDetails.login;
  const userName = escapeHtml(user.name || "there");

  const html = `
    <div style="font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin:0; padding:0; background:#020617; color:#ffffff;">
      <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
        <tr>
          <td align="center" style="padding:24px 16px;">
            <table width="600" cellpadding="0" cellspacing="0" role="presentation" style="border-radius:24px; overflow:hidden; background:#08111f; border:1px solid rgba(255,255,255,0.08);">
              <tr>
                <td style="padding:28px 32px; text-align:center; background:linear-gradient(135deg,#0f172a,#111827);">
                  <div style="display:inline-flex; align-items:center; gap:14px; justify-content:center; margin-bottom:20px;">
                    <div style="width:56px; height:56px; border-radius:16px; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg, #00f0ff, #6366f1); font-size:18px; font-weight:900; color:#020617; letter-spacing:0.04em;">HS</div>
                    <div style="text-align:left; color:#f8fafc;">
                      <div style="font-size:12px; letter-spacing:0.24em; text-transform:uppercase; color:#38bdf8; font-weight:700;">${APP_NAME}</div>
                      <div style="font-size:20px; font-weight:800;">Secure access</div>
                    </div>
                  </div>
                  <h1 style="margin:0; font-size:28px; line-height:1.2; color:#ffffff;">${details.title}</h1>
                </td>
              </tr>
              <tr>
                <td style="padding:28px 32px;">
                  <p style="margin:0 0 12px; color:#cbd5e1; font-size:15px; line-height:1.7;">
                    Hello ${userName},<br />
                    ${details.subtitle}
                  </p>

                  <p style="margin:20px 0 12px; color:#e2e8f0; font-size:14px; font-weight:700; text-transform:uppercase; letter-spacing:0.08em;">${details.heading}</p>

                  <div style="display:flex; justify-content:center; margin:16px 0 24px;">
                    <span style="padding:20px 30px; border-radius:18px; background:#111827; border:1px solid rgba(255,255,255,0.08); font-size:32px; letter-spacing:10px; font-weight:800; color:#ffffff;">${otp}</span>
                  </div>

                  <p style="margin:0 0 12px; color:#cbd5e1; font-size:15px; line-height:1.6;">
                    This code expires in 10 minutes and is required to ${details.actionText}.
                  </p>

                  <p style="margin:0; color:#94a3b8; font-size:14px; line-height:1.7;">
                    If you did not request this code, you can safely ignore this email. Please do not share this code with anyone.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding:0 32px 28px; text-align:center;">
                  <a href="${APP_URL}" style="display:inline-block; text-decoration:none; padding:14px 28px; border-radius:999px; background:linear-gradient(135deg,#00f0ff,#6366f1); color:#020617; font-weight:700;">Open ${APP_NAME}</a>
                </td>
              </tr>
              <tr>
                <td style="padding:0 32px 28px; color:#94a3b8; font-size:12px; text-align:center;">
                  ${APP_NAME} • Built for secure streaming and learning.
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </div>
  `;

  const info = await transporter.sendMail({
    from: `${APP_NAME} <${FROM_EMAIL}>`,
    to: email,
    subject: details.title,
    html,
  });

  if (info?.messageId) {
    console.info(`📨 Email sent for ${APP_NAME}: ${info.messageId}`);
  }

  return { success: true, previewUrl: mailboxUrl || nodemailer.getTestMessageUrl(info) || null };
}
