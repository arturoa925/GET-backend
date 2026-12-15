const jwt = require("jsonwebtoken");
require("dotenv").config();

const JWT_SECRET = process.env.JWT_SECRET;
const PURPOSE = "email-unsubscribe";

function signUnsubscribeToken({ subscriberId, subscribedToId }) {
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is required to sign unsubscribe tokens");
  }
  return jwt.sign(
    {
      purpose: PURPOSE,
      subscriberId,
      subscribedToId,
    },
    JWT_SECRET,
    { expiresIn: "90d" }
  );
}

function verifyUnsubscribeToken(token) {
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is required to verify unsubscribe tokens");
  }
  const payload = jwt.verify(token, JWT_SECRET);
  if (
    !payload ||
    payload.purpose !== PURPOSE ||
    !payload.subscriberId ||
    !payload.subscribedToId
  ) {
    const err = new Error("Invalid unsubscribe token");
    err.code = "INVALID_UNSUBSCRIBE_TOKEN";
    throw err;
  }
  return {
    subscriberId: payload.subscriberId,
    subscribedToId: payload.subscribedToId,
  };
}

function frontendBaseUrl() {
  return (
    process.env.FRONTEND_URL ||
    process.env.CLIENT_URL ||
    "http://localhost:5173"
  ).replace(/\/$/, "");
}

function apiBaseUrl() {
  return (
    process.env.API_PUBLIC_URL ||
    process.env.BACKEND_URL ||
    `http://127.0.0.1:${process.env.PORT || 3004}`
  ).replace(/\/$/, "");
}

function unsubscribeUrls({ subscriberId, subscribedToId }) {
  const token = signUnsubscribeToken({ subscriberId, subscribedToId });
  const apiUrl = `${apiBaseUrl()}/unsubscribe/${encodeURIComponent(token)}`;
  const pageUrl = `${frontendBaseUrl()}/unsubscribe?token=${encodeURIComponent(token)}`;
  return { token, apiUrl, pageUrl };
}

module.exports = {
  signUnsubscribeToken,
  verifyUnsubscribeToken,
  frontendBaseUrl,
  apiBaseUrl,
  unsubscribeUrls,
};
