const router = require("express").Router();
const { Users, Subscribe } = require("../models");
const {
  verifyUnsubscribeToken,
  frontendBaseUrl,
} = require("../utils/unsubscribeToken");

async function loadSubscriptionContext(token) {
  const { subscriberId, subscribedToId } = verifyUnsubscribeToken(token);
  const [subscriber, subscribedTo, subscription] = await Promise.all([
    Users.findByPk(subscriberId, {
      attributes: ["id", "userName", "email"],
    }),
    Users.findByPk(subscribedToId, {
      attributes: ["id", "userName", "profilePic"],
    }),
    Subscribe.findOne({
      where: { subscriberId, subscribedToId },
    }),
  ]);
  return { subscriberId, subscribedToId, subscriber, subscribedTo, subscription };
}

function wantsJson(req) {
  const accept = String(req.headers.accept || "");
  return (
    req.query.format === "json" ||
    accept.includes("application/json") ||
    req.xhr
  );
}

// GET /unsubscribe/:token — confirm payload for SPA, or redirect browsers to FE page
router.get("/:token", async (req, res) => {
  try {
    const token = decodeURIComponent(req.params.token);
    const ctx = await loadSubscriptionContext(token);

    if (wantsJson(req)) {
      return res.status(200).json({
        ok: true,
        alreadyUnsubscribed: !ctx.subscription,
        subscriber: ctx.subscriber
          ? { id: ctx.subscriber.id, userName: ctx.subscriber.userName }
          : null,
        subscribedTo: ctx.subscribedTo
          ? {
              id: ctx.subscribedTo.id,
              userName: ctx.subscribedTo.userName,
              profilePic: ctx.subscribedTo.profilePic,
            }
          : null,
        token,
      });
    }

    const page = `${frontendBaseUrl()}/unsubscribe?token=${encodeURIComponent(token)}`;
    return res.redirect(302, page);
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
      if (wantsJson(req)) {
        return res.status(400).json({ ok: false, error: "Invalid or expired unsubscribe link" });
      }
      return res.redirect(
        302,
        `${frontendBaseUrl()}/unsubscribe?error=${encodeURIComponent("invalid")}`
      );
    }
    console.error("Unsubscribe GET failed:", error);
    return res.status(400).json({ ok: false, error: "Unable to open unsubscribe link" });
  }
});

// POST /unsubscribe/:token — one-click / confirmed removal (idempotent, no auth)
router.post("/:token", async (req, res) => {
  try {
    const token = decodeURIComponent(req.params.token);
    const ctx = await loadSubscriptionContext(token);

    let removed = 0;
    if (ctx.subscription) {
      removed = await Subscribe.destroy({
        where: {
          subscriberId: ctx.subscriberId,
          subscribedToId: ctx.subscribedToId,
        },
      });
    }

    return res.status(200).json({
      ok: true,
      removed: removed > 0,
      alreadyUnsubscribed: removed === 0,
      subscribedTo: ctx.subscribedTo
        ? { id: ctx.subscribedTo.id, userName: ctx.subscribedTo.userName }
        : null,
    });
  } catch (error) {
    if (error.name === "TokenExpiredError" || error.name === "JsonWebTokenError") {
      return res.status(400).json({ ok: false, error: "Invalid or expired unsubscribe link" });
    }
    console.error("Unsubscribe POST failed:", error);
    return res.status(400).json({ ok: false, error: "Unable to unsubscribe" });
  }
});

module.exports = router;
