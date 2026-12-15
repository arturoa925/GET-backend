const sgMail = require("@sendgrid/mail");
require("dotenv").config();
const { writeEmailPreview } = require("../utils/emailPreview");
const { apiBaseUrl } = require("../utils/unsubscribeToken");

const apiKey = process.env.SENDGRID_API_KEY || "";
const hasSendGrid =
  Boolean(apiKey) &&
  apiKey !== "undefined" &&
  !/^your[_-]?/i.test(apiKey) &&
  apiKey.length > 20;

if (hasSendGrid) {
  sgMail.setApiKey(apiKey);
}

const DEFAULT_FROM = "ayalaarturo925@gmail.com";

function persistLocalPreview(msg, options = {}) {
  try {
    const preview = writeEmailPreview(options.previewSlug || "email", msg.html, {
      to: msg.to,
      from: msg.from,
      subject: msg.subject,
      text: msg.text,
      headers: msg.headers || null,
      unsubscribePageUrl: options.unsubscribePageUrl || null,
      unsubscribeApiUrl: options.unsubscribeApiUrl || null,
      ctaUrl: options.ctaUrl || null,
    });
    const previewUrl = `${apiBaseUrl()}/dev/email-previews/${encodeURIComponent(preview.htmlName)}`;
    console.log(`[email:preview] ${previewUrl}`);
    return { ...preview, previewUrl };
  } catch (error) {
    console.error("[email:preview] failed to write preview file:", error.message);
    return null;
  }
}

/**
 * Send an email via SendGrid, or log + write HTML preview locally.
 *
 * @param {string} to
 * @param {string} subject
 * @param {string} text
 * @param {string} html
 * @param {{
 *   unsubscribeApiUrl?: string,
 *   unsubscribePageUrl?: string,
 *   previewSlug?: string,
 *   ctaUrl?: string,
 * }} [options]
 */
const sendEmail = async (to, subject, text, html, options = {}) => {
  const unsubscribeApiUrl = options.unsubscribeApiUrl || null;
  const unsubscribePageUrl =
    options.unsubscribePageUrl || unsubscribeApiUrl || null;

  const msg = {
    to,
    from: process.env.SENDGRID_FROM || DEFAULT_FROM,
    subject,
    text: text || "",
    html: html || "",
  };

  if (unsubscribeApiUrl) {
    msg.headers = {
      "List-Unsubscribe": `<${unsubscribeApiUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    };
  }

  const logPayload = {
    to: msg.to,
    from: msg.from,
    subject: msg.subject,
    text: msg.text,
    html: msg.html,
    headers: msg.headers || null,
    unsubscribePageUrl,
    unsubscribeApiUrl,
    ctaUrl: options.ctaUrl || null,
  };

  if (!hasSendGrid) {
    console.log("[email:local] SendGrid not configured — logging email instead");
    console.log(JSON.stringify(logPayload, null, 2));
    const preview = persistLocalPreview(msg, options);
    return { local: true, msg, preview };
  }

  try {
    const result = await sgMail.send(msg);
    // Still keep a local preview in development for visual QA.
    if (process.env.EMAIL_WRITE_PREVIEWS !== "0") {
      persistLocalPreview(msg, options);
    }
    return result;
  } catch (error) {
    console.error(
      "[email] SendGrid send failed; logging email body for local testing:",
      error.message
    );
    console.log(JSON.stringify(logPayload, null, 2));
    const preview = persistLocalPreview(msg, options);
    return { local: true, error: error.message, msg, preview };
  }
};

module.exports = sendEmail;
