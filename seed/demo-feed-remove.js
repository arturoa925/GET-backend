/**
 * Removes only demo feed rows created by seed/demo-feed.js.
 * Deletes demo comments on [demo] posts, then those posts, then
 * demo users (email demo+*@get.local). Does not touch other data.
 *
 * Run: node seed/demo-feed-remove.js
 */

require("dotenv").config();

const { Op } = require("sequelize");
const { Users, Posts, Comments } = require("../models");
const sequelize = require("../config/connection");

const DEMO_TAG = "[demo]";

async function main() {
  const url = process.env.DATABASE_URL || "";
  if (url && !/localhost|127\.0\.0\.1/i.test(url)) {
    console.error(
      "Refusing to run: DATABASE_URL does not look local. This script is local-only."
    );
    process.exit(1);
  }

  try {
    await sequelize.authenticate();

    const demoPostRows = await Posts.findAll({
      where: {
        title: {
          [Op.like]: `${DEMO_TAG}%`,
        },
      },
      attributes: ["id"],
    });
    const demoPostIds = demoPostRows.map((row) => row.id);

    let demoComments = 0;
    if (demoPostIds.length) {
      demoComments = await Comments.destroy({
        where: {
          post_id: {
            [Op.in]: demoPostIds,
          },
        },
      });
    }

    const demoPosts = await Posts.destroy({
      where: {
        title: {
          [Op.like]: `${DEMO_TAG}%`,
        },
      },
    });

    const demoUsers = await Users.destroy({
      where: {
        email: {
          [Op.like]: "demo+%@get.local",
        },
      },
    });

    console.log(
      `Removed ${demoComments} demo comment(s), ${demoPosts} demo post(s), and ${demoUsers} demo user(s).`
    );
  } catch (error) {
    console.error("Demo feed remove failed:", error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();
