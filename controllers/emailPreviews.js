const router = require("express").Router();
const {
  listEmailPreviews,
  readEmailPreview,
  ensurePreviewDir,
  PREVIEW_DIR,
} = require("../utils/emailPreview");
const {
  buildSubscribeConfirmationEmail,
  buildNewPostAlertEmail,
  buildPostCreatedEmail,
  buildProfileUpdatedEmail,
} = require("../utils/siteEmails");
const { writeEmailPreview } = require("../utils/emailPreview");
const { unsubscribeUrls, apiBaseUrl } = require("../utils/unsubscribeToken");

function allowDevPreviews() {
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.EMAIL_PREVIEWS === "1"
  );
}

function guard(req, res, next) {
  if (!allowDevPreviews()) {
    return res.status(404).json({ error: "Not found" });
  }
  return next();
}

router.use(guard);

router.get("/", (req, res) => {
  ensurePreviewDir();
  const items = listEmailPreviews();
  const base = apiBaseUrl();

  if ((req.headers.accept || "").includes("application/json")) {
    return res.json({
      dir: PREVIEW_DIR,
      index: `${base}/dev/email-previews`,
      samples: `${base}/dev/email-previews/samples`,
      items,
    });
  }

  const rows = items
    .map(
      (item) =>
        `<li style="margin:0 0 10px 0;"><a href="${item.url}">${item.name}</a> <span style="color:#737373;font-size:12px;">${item.mtime}</span></li>`
    )
    .join("") || `<li style="color:#737373;">No previews yet. Open <a href="/dev/email-previews/samples">/dev/email-previews/samples</a> to generate sample emails.</li>`;

  res.type("html").send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Email previews</title>
</head>
<body style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#FAFAFA;color:#0A0A0A;">
  <main style="max-width:720px;margin:0 auto;padding:40px 20px;">
    <p style="margin:0 0 8px 0;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#737373;font-weight:600;">GET Insights · local</p>
    <h1 style="margin:0 0 8px 0;font-size:28px;">Email previews</h1>
    <p style="margin:0 0 24px 0;color:#737373;font-size:14px;line-height:1.5;">Rendered HTML from recent local sends. Folder: <code>${PREVIEW_DIR}</code></p>
    <p style="margin:0 0 24px 0;"><a href="/dev/email-previews/samples" style="color:#2563EB;">Generate sample emails</a></p>
    <ul style="padding-left:18px;margin:0;">${rows}</ul>
  </main>
</body>
</html>`);
});

router.get("/samples", (req, res) => {
  const demoUnsub = unsubscribeUrls({
    subscriberId: "11111111-1111-4111-8111-111111111101",
    subscribedToId: "11111111-1111-4111-8111-111111111102",
  });

  const samples = [
    buildSubscribeConfirmationEmail({
      subscriberName: "demo_maya",
      subscribedToName: "demo_jordan",
      subscribedToId: "11111111-1111-4111-8111-111111111102",
      unsubscribePageUrl: demoUnsub.pageUrl,
    }),
    buildNewPostAlertEmail({
      authorName: "demo_jordan",
      postTitle: "[demo] Tiny Express middleware that saved our logs",
      postId: 35,
      unsubscribePageUrl: demoUnsub.pageUrl,
    }),
    buildPostCreatedEmail({
      authorName: "demo_jordan",
      postTitle: "[demo] Tiny Express middleware that saved our logs",
      postId: 35,
    }),
    buildProfileUpdatedEmail({
      userName: "demo_maya",
      userId: "11111111-1111-4111-8111-111111111101",
    }),
  ];

  const written = samples.map((sample) => {
    const preview = writeEmailPreview(sample.previewSlug, sample.html, {
      subject: sample.subject,
      text: sample.text,
      sample: true,
    });
    return {
      slug: sample.previewSlug,
      subject: sample.subject,
      url: `/dev/email-previews/${encodeURIComponent(preview.htmlName)}`,
    };
  });

  if ((req.headers.accept || "").includes("application/json")) {
    return res.json({ ok: true, written });
  }

  const links = written
    .map(
      (item) =>
        `<li style="margin:0 0 10px 0;"><a href="${item.url}">${item.slug}</a> — ${item.subject}</li>`
    )
    .join("");

  res.type("html").send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Sample email previews</title>
</head>
<body style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;padding:40px 20px;background:#FAFAFA;">
  <h1>Sample emails generated</h1>
  <ul>${links}</ul>
  <p><a href="/dev/email-previews">Back to index</a></p>
</body>
</html>`);
});

router.get("/:name", (req, res) => {
  const preview = readEmailPreview(req.params.name);
  if (!preview) {
    return res.status(404).send("Preview not found");
  }
  return res.type("html").send(preview.html);
});

module.exports = router;
