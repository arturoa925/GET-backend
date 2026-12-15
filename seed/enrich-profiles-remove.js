/**
 * Clears profile enrichment written by seed/enrich-profiles.js.
 * Nulls display/headline/bio/location/links and character:* profilePics.
 * Does not change email, password, userName, topics, or users themselves.
 *
 * Run: node seed/enrich-profiles-remove.js
 */

require("dotenv").config();

const { Users } = require("../models");
const sequelize = require("../config/connection");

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
    const users = await Users.findAll();
    let cleared = 0;

    for (const user of users) {
      const pic = user.profilePic || "";
      const clearPic = typeof pic === "string" && pic.startsWith("character:");
      await user.update(
        {
          displayName: null,
          headline: null,
          bio: null,
          location: null,
          githubUrl: null,
          linkedinUrl: null,
          twitterUrl: null,
          websiteUrl: null,
          ...(clearPic ? { profilePic: null } : {}),
        },
        { hooks: false }
      );
      cleared += 1;
    }

    console.log(`Cleared enrichment fields on ${cleared} users.`);
    console.log("Re-apply with: node seed/enrich-profiles.js");
    console.log("Demo bios can be restored with: node seed/demo-feed.js");
  } catch (error) {
    console.error("Enrich profiles remove failed:", error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();
