const router = require("express").Router();
const Users = require("../models/Users");
const Posts = require("../models/Posts");
const Comments = require("../models/Comments");
const jwt = require("jsonwebtoken");
const tokenauth = require("../utils/tokenauth");
const sendEmail = require("./Sendgrid");
const Subscribe = require("../models/Subscribe");
const { unsubscribeUrls } = require("../utils/unsubscribeToken");
const {
  buildNewPostAlertEmail,
  buildPostCreatedEmail,
} = require("../utils/siteEmails");
const {
  computeReputationMap,
  publicUserFields,
} = require("../utils/reputation");
const { Op } = require("sequelize");
const { getLinkPreview } = require("link-preview-js");

const USER_PUBLIC_ATTRS = [
  "id",
  "userName",
  "profilePic",
  "displayName",
  "headline",
  "bio",
  "location",
  "githubUrl",
  "linkedinUrl",
  "twitterUrl",
  "websiteUrl",
  "topics",
  "createdAt",
];

async function withAuthorReputation(posts) {
  const list = Array.isArray(posts) ? posts : posts ? [posts] : [];
  const userIds = [];
  for (const post of list) {
    if (post.User?.id) userIds.push(post.User.id);
    for (const comment of post.Comments || []) {
      if (comment.User?.id) userIds.push(comment.User.id);
    }
  }
  const reputations = await computeReputationMap(userIds);

  const attach = (user) => {
    if (!user) return null;
    const safe = publicUserFields(user);
    return {
      ...safe,
      reputation: reputations[String(safe.id)] || null,
    };
  };

  return list.map((post) => {
    const json = typeof post.toJSON === "function" ? post.toJSON() : { ...post };
    json.User = attach(json.User);
    json.Comments = (json.Comments || []).map((comment) => ({
      ...comment,
      User: attach(comment.User),
    }));
    return json;
  });
}

/// * create a new post
router.post("/", tokenauth, async (req, res) => {
  try {
    console.log("Received request body:", req.body);
    const userId = req.user.id;

    const newPost = await Posts.create({
      // in insomnia, the user_id is not
      // required because we are getting
      // the user_id from the token
      user_id: userId,
      date: req.body.date,
      title: req.body.title,
      content: req.body.content,
      likes: req.body.likes,
      dislikes: req.body.dislikes,
      topics: req.body.topics,
    });

    const user = await Users.findByPk(userId);

    // * Get all subscribers
    const subscribers = await Subscribe.findAll({
      where: {
        subscribedToId: userId,
      },
      include: [{ model: Users, as: 'Subscriber' }],
    });

    // * Alert subscribers (signed unsubscribe + post link)
    const subEmailPromises = subscribers.map((subscription) => {
      const subscriberUser = subscription.Subscriber;
      console.log(`Sending email to subscriber: ${subscriberUser.email}`);
      const links = unsubscribeUrls({
        subscriberId: subscription.subscriberId,
        subscribedToId: subscription.subscribedToId,
      });
      const mail = buildNewPostAlertEmail({
        authorName: user.userName,
        postTitle: newPost.title,
        postId: newPost.id,
        unsubscribePageUrl: links.pageUrl,
      });
      return sendEmail(subscriberUser.email, mail.subject, mail.text, mail.html, {
        unsubscribeApiUrl: links.apiUrl,
        unsubscribePageUrl: links.pageUrl,
        previewSlug: mail.previewSlug,
        ctaUrl: mail.meta.ctaUrl,
      });
    });

    await Promise.all(subEmailPromises);

    // * Notice to post owner
    const ownerMail = buildPostCreatedEmail({
      authorName: user.userName,
      postTitle: newPost.title,
      postId: newPost.id,
    });
    await sendEmail(
      user.email,
      ownerMail.subject,
      ownerMail.text,
      ownerMail.html,
      {
        previewSlug: ownerMail.previewSlug,
        ctaUrl: ownerMail.meta.ctaUrl,
      }
    );

    res.status(200).json(newPost);
  } catch (err) {
    res.status(400).json(err);
  }
});

// * delete a post
router.delete("/:id", tokenauth, async (req, res) => {
  try {
    const post = await Posts.findByPk(req.params.id);

    // Check if post exists
    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    // Check if the user is authorized to delete the post
    if (post.user_id !== req.user.id) {
      return res
        .status(401)
        .json({ error: "Unauthorized: You can only delete your own posts" });
    }

    // Delete the post
    await post.destroy();
    return res.status(200).json({ message: "Post successfully deleted" });
  } catch (err) {
    console.error("Error deleting post:", err);
    return res.status(500).json({ error: "Internal Server Error" });
  }
});

// * get all posts
router.get("/", async (req, res) => {
  try {
    const posts = await Posts.findAll({
      include: [
        { model: Users, attributes: USER_PUBLIC_ATTRS },
        {
          model: Comments,
          include: [{ model: Users, attributes: USER_PUBLIC_ATTRS }],
        },
      ],
    });

    res.status(200).json(await withAuthorReputation(posts));
  } catch (err) {
    res.status(400).json(err);
  }
});

// * get post by id
router.get("/:id", async (req, res) => {
  try {
    const post = await Posts.findByPk(req.params.id, {
      include: [{ model: Users, attributes: USER_PUBLIC_ATTRS }],
    });

    if (!post) {
      return res.status(404).json({ error: "Post not found" });
    }

    const [enriched] = await withAuthorReputation([post]);
    res.status(200).json(enriched);
  } catch (err) {
    res.status(400).json(err);
  }
});

// * like a post
router.put("/like/:id", tokenauth, async (req, res) => {
  try {
    const post = await Posts.findByPk(req.params.id);

    post.likes += 1;

    await post.save();

    res.status(200).json(post);
  } catch (err) {
    res.status(400).json(err);
  }
});

// * dislike a post
router.put("/dislike/:id", tokenauth, async (req, res) => {
  try {
    const post = await Posts.findByPk(req.params.id);

    post.dislikes += 1;

    await post.save();

    res.status(200).json(post);
  } catch (err) {
    res.status(400).json(err);
  }
});

// * retrieve all posts by a user
router.get("/user/:id", async (req, res) => {
  try {
    const posts = await Posts.findAll({
      where: {
        user_id: req.params.id,
      },
      include: [{ model: Users, attributes: USER_PUBLIC_ATTRS }],
    });

    res.status(200).json(await withAuthorReputation(posts));
  } catch (err) {
    res.status(400).json(err);
  }
});

// * update or edit a post
router.put("/:id", tokenauth, async (req, res) => {
  try {
    const post = await Posts.findByPk(req.params.id);

    if (post.user_id === req.user.id) {
      post.date = req.body.date;
      post.title = req.body.title;
      post.content = req.body.content;

      await post.save();

      res.status(200).json(post);
    } else {
      res
        .status(401)
        .json("Error updating post; need to be the owner of the post");
    }
  } catch (err) {
    res.status(400).json(err);
  }
});

// * get all posts by topic
router.get("/topic/:topic", async (req, res) => {
  try {
    const posts = await Posts.findAll({
      where: {
        topics: {
          [Op.contains]: [req.params.topic], // For array or JSONB column
        },
      },
      include: [{ model: Users }],
    });

    res.status(200).json(posts);
  } catch (err) {
    console.error("Error fetching posts by topic:", err);
    res.status(400).json(err);
  }
});

// * get preview of a link
router.get("/proxy/preview", async (req, res) => {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ error: "URL is required" });
  }

  try {
    const preview = await getLinkPreview(url);
    res.json(preview);
  } catch (error) {
    console.error("Error fetching link preview:", error);
    res.status(500).json({ error: "Failed to fetch link preview" });
  }
});

module.exports = router;
