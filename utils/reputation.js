const { Posts, Comments, Subscribe } = require("../models");

function tallyTopics(posts) {
  const counts = {};
  for (const post of posts) {
    for (const topic of post.topics || []) {
      const key = String(topic || "").trim();
      if (!key) continue;
      counts[key] = (counts[key] || 0) + 1;
    }
  }
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([topic, count]) => ({ topic, count }));
}

function buildBadges({
  insightsCount,
  likesReceived,
  commentLikesReceived,
  commentsCount,
  topTopics,
}) {
  const badges = [];
  if (insightsCount >= 1) {
    badges.push({ id: "first-insight", label: "First insight" });
  }
  if (likesReceived >= 10) {
    badges.push({ id: "likes-10", label: "10 likes" });
  }
  if (likesReceived >= 50) {
    badges.push({ id: "likes-50", label: "Well liked" });
  }
  if (insightsCount >= 5) {
    badges.push({ id: "insights-5", label: "Regular" });
  }
  const top = topTopics[0];
  if (top && top.count >= 3) {
    badges.push({
      id: `top-${top.topic.toLowerCase().replace(/\s+/g, "-")}`,
      label: `Top in ${top.topic}`,
    });
  }
  if (commentLikesReceived >= 8 || (commentsCount >= 5 && commentLikesReceived >= 3)) {
    badges.push({ id: "helpful-commenter", label: "Helpful commenter" });
  }
  return badges;
}

async function computeReputation(userId) {
  if (!userId) {
    return {
      insightsCount: 0,
      likesReceived: 0,
      followersCount: 0,
      commentsCount: 0,
      commentLikesReceived: 0,
      topTopics: [],
      badges: [],
      score: 0,
    };
  }

  const [posts, comments, followersCount] = await Promise.all([
    Posts.findAll({
      where: { user_id: userId },
      attributes: ["id", "likes", "topics"],
    }),
    Comments.findAll({
      where: { user_id: userId },
      attributes: ["id", "likes"],
    }),
    Subscribe.count({ where: { subscribedToId: userId } }),
  ]);

  const insightsCount = posts.length;
  const likesReceived = posts.reduce((sum, post) => sum + (post.likes || 0), 0);
  const commentsCount = comments.length;
  const commentLikesReceived = comments.reduce(
    (sum, comment) => sum + (comment.likes || 0),
    0
  );
  const topTopics = tallyTopics(posts).slice(0, 5);
  const badges = buildBadges({
    insightsCount,
    likesReceived,
    commentLikesReceived,
    commentsCount,
    topTopics,
  });
  const score = likesReceived + commentLikesReceived + insightsCount * 2;

  return {
    insightsCount,
    likesReceived,
    followersCount,
    commentsCount,
    commentLikesReceived,
    topTopics,
    badges,
    score,
  };
}

async function computeReputationMap(userIds) {
  const unique = [...new Set((userIds || []).filter(Boolean).map(String))];
  const entries = await Promise.all(
    unique.map(async (id) => [id, await computeReputation(id)])
  );
  return Object.fromEntries(entries);
}

function publicUserFields(user) {
  if (!user) return null;
  const raw = typeof user.toJSON === "function" ? user.toJSON() : user;
  const {
    password,
    ...safe
  } = raw;
  return {
    id: safe.id,
    userName: safe.userName,
    displayName: safe.displayName || null,
    headline: safe.headline || null,
    bio: safe.bio || null,
    location: safe.location || null,
    profilePic: safe.profilePic || null,
    topics: safe.topics || [],
    githubUrl: safe.githubUrl || null,
    linkedinUrl: safe.linkedinUrl || null,
    twitterUrl: safe.twitterUrl || null,
    websiteUrl: safe.websiteUrl || null,
    createdAt: safe.createdAt || null,
  };
}

function authorLabel(user) {
  if (!user) return "Developer";
  return user.displayName || user.userName || "Developer";
}

module.exports = {
  computeReputation,
  computeReputationMap,
  publicUserFields,
  authorLabel,
  buildBadges,
};
