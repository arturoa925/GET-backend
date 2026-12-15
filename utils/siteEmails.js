const { renderEmail } = require("./emailTemplate");
const { frontendBaseUrl } = require("./unsubscribeToken");

function siteUrl(pathname = "/") {
  const base = frontendBaseUrl();
  if (!pathname) return base;
  return `${base}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}

function profileUrl(userId) {
  return siteUrl(`/profile/${userId}`);
}

function postUrl(postId) {
  return siteUrl(`/post/${postId}`);
}

/** Confirmation after someone subscribes to another user's alerts. */
function buildSubscribeConfirmationEmail({
  subscriberName,
  subscribedToName,
  subscribedToId,
  unsubscribePageUrl,
}) {
  const ctaUrl = profileUrl(subscribedToId);
  const name = subscribedToName || "this account";
  return {
    subject: "Subscription confirmed",
    previewSlug: "subscribe-confirmation",
    ...renderEmail({
      preheader: `You’re subscribed to alerts for ${name}.`,
      title: "Subscription confirmed",
      bodyLines: [
        `Hi ${subscriberName || "there"},`,
        `You’re subscribed to email alerts for ${name}. We’ll let you know when they publish something new.`,
      ],
      ctaLabel: "View profile",
      ctaUrl,
      footerNote: "You’re receiving this because you subscribed to email alerts.",
      unsubscribeUrl: unsubscribePageUrl,
    }),
    meta: { ctaUrl },
  };
}

/** Alert to a subscriber when someone they follow publishes. */
function buildNewPostAlertEmail({
  authorName,
  postTitle,
  postId,
  unsubscribePageUrl,
}) {
  const ctaUrl = postUrl(postId);
  const author = authorName || "Someone";
  const title = postTitle || "a new post";
  return {
    subject: "New post",
    previewSlug: "new-post-alert",
    ...renderEmail({
      preheader: `${author} published a new post.`,
      title: "New post",
      bodyLines: [
        `${author} published a new post.`,
        title,
      ],
      ctaLabel: "Read post",
      ctaUrl,
      footerNote: "You’re receiving this because you subscribed to email alerts.",
      unsubscribeUrl: unsubscribePageUrl,
    }),
    meta: { ctaUrl },
  };
}

/** Notice to the author after they publish. */
function buildPostCreatedEmail({ authorName, postTitle, postId }) {
  const ctaUrl = postUrl(postId);
  return {
    subject: "Post published",
    previewSlug: "post-created",
    ...renderEmail({
      preheader: "Your post was published.",
      title: "Post published",
      bodyLines: [
        `Hi ${authorName || "there"},`,
        "Your post was published successfully.",
        postTitle || "Untitled post",
      ],
      ctaLabel: "View post",
      ctaUrl,
      footerNote: "You’re receiving this because you published a post on GET Insights.",
    }),
    meta: { ctaUrl },
  };
}

/** Notice after a profile update. */
function buildProfileUpdatedEmail({ userName, userId }) {
  const ctaUrl = profileUrl(userId);
  return {
    subject: "Profile updated",
    previewSlug: "profile-updated",
    ...renderEmail({
      preheader: "Your profile was updated.",
      title: "Profile updated",
      bodyLines: [
        `Hi ${userName || "there"},`,
        "Your profile was updated. If you didn’t make this change, review your account settings.",
      ],
      ctaLabel: "View profile",
      ctaUrl,
      footerNote: "You’re receiving this because your GET Insights profile changed.",
    }),
    meta: { ctaUrl },
  };
}

module.exports = {
  siteUrl,
  profileUrl,
  postUrl,
  buildSubscribeConfirmationEmail,
  buildNewPostAlertEmail,
  buildPostCreatedEmail,
  buildProfileUpdatedEmail,
};
