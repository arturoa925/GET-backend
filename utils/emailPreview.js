const fs = require("fs");
const path = require("path");

const PREVIEW_DIR =
  process.env.EMAIL_PREVIEW_DIR ||
  path.join(__dirname, "..", "tmp", "email-previews");

function ensurePreviewDir() {
  fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  return PREVIEW_DIR;
}

function safeSlug(value) {
  return String(value || "email")
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "email";
}

/**
 * Write rendered HTML for local browser preview.
 * Returns absolute file path and relative filename.
 */
function writeEmailPreview(slug, html, meta = {}) {
  const dir = ensurePreviewDir();
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const base = `${safeSlug(slug)}-${stamp}`;
  const htmlName = `${base}.html`;
  const jsonName = `${base}.json`;
  const htmlPath = path.join(dir, htmlName);
  const jsonPath = path.join(dir, jsonName);

  fs.writeFileSync(htmlPath, html, "utf8");
  fs.writeFileSync(
    jsonPath,
    JSON.stringify(
      {
        slug: safeSlug(slug),
        writtenAt: new Date().toISOString(),
        ...meta,
        htmlFile: htmlName,
      },
      null,
      2
    ),
    "utf8"
  );

  return {
    dir,
    htmlPath,
    htmlName,
    jsonPath,
  };
}

function listEmailPreviews() {
  const dir = ensurePreviewDir();
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".html"))
    .sort()
    .reverse()
    .map((name) => {
      const full = path.join(dir, name);
      const stat = fs.statSync(full);
      return {
        name,
        mtime: stat.mtime.toISOString(),
        url: `/dev/email-previews/${encodeURIComponent(name)}`,
      };
    });
}

function readEmailPreview(name) {
  const dir = ensurePreviewDir();
  const safe = path.basename(name);
  if (!safe.endsWith(".html")) return null;
  const full = path.join(dir, safe);
  if (!full.startsWith(dir) || !fs.existsSync(full)) return null;
  return { path: full, html: fs.readFileSync(full, "utf8"), name: safe };
}

module.exports = {
  PREVIEW_DIR,
  ensurePreviewDir,
  writeEmailPreview,
  listEmailPreviews,
  readEmailPreview,
};
