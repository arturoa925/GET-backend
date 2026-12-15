const router = require("express").Router();
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const { Users } = require("../models");

const {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI,
  GITHUB_CLIENT_ID,
  GITHUB_CLIENT_SECRET,
  GITHUB_REDIRECT_URI,
  CLIENT_WEB_URL,
  JWT_SECRET,
} = process.env;

const q = (obj) =>
  Object.entries(obj)
    .map(
      ([k, v]) =>
        `${encodeURIComponent(k)}=${encodeURIComponent(v ?? "")}`
    )
    .join("&");

function requireEnv(res, pairs) {
  const missing = pairs.filter(([, v]) => !(v || "").trim()).map(([k]) => k);
  if (missing.length) {
    res.status(500).json({
      message: "Missing OAuth environment variables",
      required: missing,
    });
    return false;
  }
  return true;
}

function sanitizeUserName(raw, fallback) {
  const base = String(raw || fallback || "user")
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 24);
  return base || "user";
}

async function uniqueUserName(preferred) {
  let candidate = sanitizeUserName(preferred);
  for (let i = 0; i < 12; i += 1) {
    const existing = await Users.findOne({ where: { userName: candidate } });
    if (!existing) return candidate;
    const suffix = Math.floor(Math.random() * 9000 + 1000);
    candidate = `${sanitizeUserName(preferred).slice(0, 18)}${suffix}`;
  }
  return `user${uuidv4().replace(/-/g, "").slice(0, 10)}`;
}

async function findOrCreateSocialUser({
  provider,
  providerId,
  email,
  userNameHint,
  displayName,
  profilePic,
}) {
  let user = await Users.findOne({ where: { provider, providerId } });
  let created = false;

  if (!user && email) {
    const byEmail = await Users.findOne({ where: { email } });
    if (byEmail) {
      await byEmail.update({
        provider,
        providerId,
        profilePic: profilePic || byEmail.profilePic,
        displayName: displayName || byEmail.displayName,
      });
      user = byEmail;
    }
  }

  if (!user) {
    if (!email) {
      const err = new Error("OAuth provider did not return an email");
      err.status = 400;
      throw err;
    }
    const userName = await uniqueUserName(userNameHint || email.split("@")[0]);
    user = await Users.create({
      id: uuidv4(),
      email,
      userName,
      password: null,
      profilePic: profilePic || null,
      displayName: displayName || userName,
      provider,
      providerId,
    });
    created = true;
  }

  return { user, created };
}

function issueToken(user) {
  return jwt.sign(
    { id: user.id, userName: user.userName },
    JWT_SECRET,
    { expiresIn: "1h" }
  );
}

function redirectToApp(res, { token, user, provider, isNew }) {
  const web = (CLIENT_WEB_URL || "http://localhost:5173").replace(/\/$/, "");
  const fragment = q({
    token,
    email: user.email || "",
    userName: user.userName || "",
    userId: user.id,
    provider,
    isNew: isNew ? "1" : "0",
  });
  return res.redirect(`${web}/oauth-complete#${fragment}`);
}

// Kick off Google OAuth
router.get("/google", (req, res) => {
  const clientId = (GOOGLE_CLIENT_ID || "").trim();
  const redirectUri = (GOOGLE_REDIRECT_URI || "").trim();
  if (!requireEnv(res, [
    ["GOOGLE_CLIENT_ID", clientId],
    ["GOOGLE_REDIRECT_URI", redirectUri],
  ])) {
    return;
  }

  const params = {
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    prompt: "select_account",
    access_type: "online",
  };
  return res.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${q(params)}`
  );
});

// Google callback
router.get("/google/callback", async (req, res) => {
  try {
    if (req.query.error) {
      return res.redirect(
        `${(CLIENT_WEB_URL || "http://localhost:5173").replace(/\/$/, "")}/login?oauth_error=${encodeURIComponent(req.query.error)}`
      );
    }

    const { code } = req.query;
    if (!code) {
      return res.status(400).json({ message: "Missing authorization code" });
    }

    if (!requireEnv(res, [
      ["GOOGLE_CLIENT_ID", GOOGLE_CLIENT_ID],
      ["GOOGLE_CLIENT_SECRET", GOOGLE_CLIENT_SECRET],
      ["GOOGLE_REDIRECT_URI", GOOGLE_REDIRECT_URI],
      ["JWT_SECRET", JWT_SECRET],
    ])) {
      return;
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: q({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_REDIRECT_URI,
        grant_type: "authorization_code",
      }),
    });
    const tokens = await tokenRes.json();
    if (!tokens.access_token) {
      return res.status(401).json({
        message: "Google token exchange failed",
        detail: tokens,
      });
    }

    const userinfoRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      { headers: { Authorization: `Bearer ${tokens.access_token}` } }
    );
    const profile = await userinfoRes.json();

    const { user, created } = await findOrCreateSocialUser({
      provider: "google",
      providerId: String(profile.sub),
      email: profile.email || null,
      userNameHint: profile.email?.split("@")[0] || profile.name,
      displayName: profile.name || profile.given_name || null,
      profilePic: profile.picture || null,
    });

    const token = issueToken(user);
    return redirectToApp(res, {
      token,
      user,
      provider: "google",
      isNew: created,
    });
  } catch (err) {
    console.error("Google OAuth error:", err);
    const web = (CLIENT_WEB_URL || "http://localhost:5173").replace(/\/$/, "");
    return res.redirect(
      `${web}/login?oauth_error=${encodeURIComponent(err.message || "oauth_failed")}`
    );
  }
});

// Kick off GitHub OAuth
router.get("/github", (req, res) => {
  const clientId = (GITHUB_CLIENT_ID || "").trim();
  const redirectUri = (GITHUB_REDIRECT_URI || "").trim();
  if (!requireEnv(res, [
    ["GITHUB_CLIENT_ID", clientId],
    ["GITHUB_REDIRECT_URI", redirectUri],
  ])) {
    return;
  }

  const params = {
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "read:user user:email",
    allow_signup: "true",
  };
  return res.redirect(`https://github.com/login/oauth/authorize?${q(params)}`);
});

// GitHub callback
router.get("/github/callback", async (req, res) => {
  try {
    if (req.query.error) {
      return res.redirect(
        `${(CLIENT_WEB_URL || "http://localhost:5173").replace(/\/$/, "")}/login?oauth_error=${encodeURIComponent(req.query.error)}`
      );
    }

    const { code } = req.query;
    if (!code) {
      return res.status(400).json({ message: "Missing authorization code" });
    }

    if (!requireEnv(res, [
      ["GITHUB_CLIENT_ID", GITHUB_CLIENT_ID],
      ["GITHUB_CLIENT_SECRET", GITHUB_CLIENT_SECRET],
      ["GITHUB_REDIRECT_URI", GITHUB_REDIRECT_URI],
      ["JWT_SECRET", JWT_SECRET],
    ])) {
      return;
    }

    const tokenRes = await fetch(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: q({
          client_id: GITHUB_CLIENT_ID,
          client_secret: GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: GITHUB_REDIRECT_URI,
        }),
      }
    );
    const tokens = await tokenRes.json();
    if (!tokens.access_token) {
      return res.status(401).json({
        message: "GitHub token exchange failed",
        detail: tokens,
      });
    }

    const userRes = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
        "User-Agent": "get-app",
        Accept: "application/vnd.github+json",
      },
    });
    const ghUser = await userRes.json();

    let primaryEmail = ghUser.email || null;
    try {
      const emailRes = await fetch("https://api.github.com/user/emails", {
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
          "User-Agent": "get-app",
          Accept: "application/vnd.github+json",
        },
      });
      const emails = await emailRes.json();
      if (Array.isArray(emails) && emails.length) {
        const primary =
          emails.find((e) => e.primary && e.verified) ||
          emails.find((e) => e.primary) ||
          emails.find((e) => e.verified) ||
          emails[0];
        if (primary?.email) primaryEmail = primary.email;
      }
    } catch (e) {
      console.warn("[OAuth/GitHub] email fetch failed:", e.message);
    }

    const { user, created } = await findOrCreateSocialUser({
      provider: "github",
      providerId: String(ghUser.id),
      email: primaryEmail,
      userNameHint: ghUser.login,
      displayName: ghUser.name || ghUser.login || null,
      profilePic: ghUser.avatar_url || null,
    });

    // Persist GitHub profile URL when available
    if (ghUser.html_url && user.githubUrl !== ghUser.html_url) {
      await user.update({ githubUrl: ghUser.html_url });
    }

    const token = issueToken(user);
    return redirectToApp(res, {
      token,
      user,
      provider: "github",
      isNew: created,
    });
  } catch (err) {
    console.error("GitHub OAuth error:", err);
    const web = (CLIENT_WEB_URL || "http://localhost:5173").replace(/\/$/, "");
    return res.redirect(
      `${web}/login?oauth_error=${encodeURIComponent(err.message || "oauth_failed")}`
    );
  }
});

// Session bootstrap after OAuth redirect (Bearer token -> user)
router.get("/me", async (req, res) => {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ")
      ? header.slice(7)
      : header || null;
    if (!token) {
      return res.status(401).json({ message: "No token provided" });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await Users.findByPk(decoded.id, {
      attributes: {
        exclude: ["password"],
      },
    });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.status(200).json({ user, token });
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
});

module.exports = router;
