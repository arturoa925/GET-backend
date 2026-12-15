/**
 * Shared minimal HTML + plain-text email layout for GET Insights.
 * Table-based + inline CSS for client compatibility; light-first with
 * a prefers-color-scheme: dark block for supporting clients.
 */

const ACCENT = "#2563EB";
const CANVAS = "#FAFAFA";
const INK = "#0A0A0A";
const MUTED = "#737373";
const LINE = "#E5E5E5";
const WHITE = "#FFFFFF";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * @param {{
 *   preheader?: string,
 *   eyebrow?: string,
 *   title: string,
 *   bodyLines?: string[],
 *   ctaLabel?: string,
 *   ctaUrl?: string,
 *   footerNote?: string,
 *   unsubscribeUrl?: string,
 * }} input
 */
function renderEmail(input) {
  const {
    preheader = "",
    eyebrow = "GET Insights",
    title,
    bodyLines = [],
    ctaLabel,
    ctaUrl,
    footerNote = "You’re receiving this because of activity on GET Insights.",
    unsubscribeUrl,
  } = input;

  const safeTitle = escapeHtml(title);
  const safeEyebrow = escapeHtml(eyebrow);
  const safePreheader = escapeHtml(preheader || title);
  const safeFooterNote = escapeHtml(footerNote);
  const bodyHtml = bodyLines
    .map(
      (line) =>
        `<p style="margin:0 0 12px 0;font-size:15px;line-height:1.55;color:${INK};">${escapeHtml(line)}</p>`
    )
    .join("");
  const bodyText = bodyLines.join("\n\n");

  const ctaHtml =
    ctaLabel && ctaUrl
      ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 8px 0;">
          <tr>
            <td align="left" bgcolor="${ACCENT}" style="border-radius:6px;background-color:${ACCENT};">
              <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:12px 18px;font-size:14px;font-weight:600;line-height:1;color:${WHITE};text-decoration:none;border-radius:6px;">${escapeHtml(ctaLabel)}</a>
            </td>
          </tr>
        </table>
        <p style="margin:0 0 8px 0;font-size:12px;line-height:1.5;color:${MUTED};">Or open: <a href="${escapeHtml(ctaUrl)}" style="color:${ACCENT};text-decoration:underline;">${escapeHtml(ctaUrl)}</a></p>`
      : "";

  const ctaText =
    ctaLabel && ctaUrl ? `\n\n${ctaLabel}:\n${ctaUrl}` : "";

  const unsubHtml = unsubscribeUrl
    ? `<p style="margin:16px 0 0 0;font-size:12px;line-height:1.5;color:${MUTED};">Don’t want these emails? <a href="${escapeHtml(unsubscribeUrl)}" style="color:${MUTED};text-decoration:underline;">Unsubscribe</a>.</p>`
    : "";
  const unsubText = unsubscribeUrl
    ? `\n\n---\nUnsubscribe from these alerts:\n${unsubscribeUrl}`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>${safeTitle}</title>
  <style>
    :root { color-scheme: light dark; }
    @media (prefers-color-scheme: dark) {
      .email-bg { background-color: #0A0A0A !important; }
      .email-card { background-color: #111111 !important; border-color: #262626 !important; }
      .email-ink { color: #FAFAFA !important; }
      .email-muted { color: #A3A3A3 !important; }
      .email-line { border-color: #262626 !important; }
    }
  </style>
</head>
<body class="email-bg" style="margin:0;padding:0;background-color:${CANVAS};">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${safePreheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-bg" style="background-color:${CANVAS};margin:0;padding:0;width:100%;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-card" style="max-width:560px;background-color:${WHITE};border:1px solid ${LINE};border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:0;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="height:4px;line-height:4px;font-size:0;background-color:${ACCENT};">&nbsp;</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 28px 8px 28px;">
              <p class="email-muted" style="margin:0 0 8px 0;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;font-weight:600;color:${MUTED};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">${safeEyebrow}</p>
              <h1 class="email-ink" style="margin:0 0 16px 0;font-size:22px;line-height:1.25;font-weight:650;color:${INK};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">${safeTitle}</h1>
              <div class="email-ink" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
                ${bodyHtml}
              </div>
              ${ctaHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:8px 28px 28px 28px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td class="email-line" style="border-top:1px solid ${LINE};padding-top:16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
                    <p class="email-muted" style="margin:0;font-size:12px;line-height:1.5;color:${MUTED};">${safeFooterNote}</p>
                    ${unsubHtml}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = [
    eyebrow,
    title,
    "",
    bodyText,
    ctaText.trim(),
    "",
    footerNote,
    unsubText.trim(),
  ]
    .filter((part, index, arr) => !(part === "" && arr[index - 1] === ""))
    .join("\n")
    .trim();

  return { html, text };
}

module.exports = {
  renderEmail,
  escapeHtml,
  colors: { ACCENT, CANVAS, INK, MUTED, LINE, WHITE },
};
