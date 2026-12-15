/**
 * Fill profile fields + character avatars for EVERY local user.
 * Additive / idempotent: never changes email, password, or userName.
 * Safe to re-run. Local DB only.
 *
 * Character pics use `character:<seed>` (rendered client-side; no network).
 *
 * Run:  node seed/enrich-profiles.js
 * Undo: node seed/enrich-profiles-remove.js
 */

require("dotenv").config();

const { Users } = require("../models");
const sequelize = require("../config/connection");

const CHARACTER_PREFIX = "character:";

function hashSeed(value) {
  const str = String(value || "get");
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function characterFor(id, offset = 0) {
  return `${CHARACTER_PREFIX}${(hashSeed(id) + offset) % 997}`;
}

function humanize(userName) {
  return String(userName || "Developer")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_.-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

/** Known users: fill by email. email/password/userName are never written. */
const BY_EMAIL = {
  "admin@admin.com": {
    displayName: "Avery Nash",
    headline: "Platform admin · insights & community",
    bio: "Keeping GET humming — curation, moderation, and the quiet infrastructure behind every share.",
    location: "San Francisco, CA",
    githubUrl: "https://github.com/get-admin",
    linkedinUrl: "https://www.linkedin.com/in/get-admin",
    twitterUrl: "https://x.com/get_admin",
    websiteUrl: "https://get.example",
    characterOffset: 1,
  },
  "admin1@admin.com": {
    displayName: "Casey Brooks",
    headline: "Product engineer · frontend systems",
    bio: "Obsessed with crisp UX and readable components. Happy to pair on accessibility fixes.",
    location: "Portland, OR",
    githubUrl: "https://github.com/casey-brooks",
    linkedinUrl: "https://www.linkedin.com/in/casey-brooks",
    twitterUrl: "https://x.com/caseybrooks",
    websiteUrl: null,
    characterOffset: 2,
  },
  "admin2@admin.com": {
    displayName: "Riley Quinn",
    headline: "Full-stack engineer · APIs & React",
    bio: "Shipping end-to-end features and writing the notes I wish past-me had left.",
    location: "Denver, CO",
    githubUrl: "https://github.com/riley-quinn",
    linkedinUrl: "https://www.linkedin.com/in/riley-quinn",
    twitterUrl: null,
    websiteUrl: "https://rileyq.example",
    characterOffset: 3,
  },
  "ayalaarturo925@gmail.com": {
    displayName: "Arturo Ayala",
    headline: "Software engineer · building GET",
    bio: "Working on the insights feed and the little details that make sharing feel human.",
    location: "California",
    githubUrl: "https://github.com/arturoa925",
    linkedinUrl: "https://www.linkedin.com/in/arturo-ayala",
    twitterUrl: "https://x.com/arturoa925",
    websiteUrl: "https://arturoa925.github.io",
    characterOffset: 4,
  },
  "frontend@dev.com": {
    displayName: "Nina Patel",
    headline: "Frontend guru · design systems & React",
    bio: "Tokens, tests, and tasteful motion. I write about the UI bugs that hide in plain sight.",
    location: "Austin, TX",
    githubUrl: "https://github.com/nina-patel",
    linkedinUrl: "https://www.linkedin.com/in/nina-patel-fe",
    twitterUrl: "https://x.com/ninapatelfe",
    websiteUrl: "https://ninapatel.example",
    characterOffset: 5,
  },
  "backend@dev.com": {
    displayName: "Omar Hassan",
    headline: "Backend master · Node, Postgres, reliability",
    bio: "Indexes, timeouts, and calm deploys. Prefer boring tech that stays up.",
    location: "Chicago, IL",
    githubUrl: "https://github.com/omar-hassan",
    linkedinUrl: "https://www.linkedin.com/in/omar-hassan-be",
    twitterUrl: "https://x.com/omarh_backend",
    websiteUrl: null,
    characterOffset: 6,
  },
  "fullstack@dev.com": {
    displayName: "Taylor Kim",
    headline: "Full-stack engineer · product-minded",
    bio: "Comfortable across the stack; happiest when the feature is small and the feedback loop is fast.",
    location: "Seattle, WA",
    githubUrl: "https://github.com/taylor-kim",
    linkedinUrl: "https://www.linkedin.com/in/taylor-kim-dev",
    twitterUrl: "https://x.com/taylorkimfs",
    websiteUrl: "https://taylorkim.example",
    characterOffset: 7,
  },
  "data@science.com": {
    displayName: "Dr. Elena Vargas",
    headline: "Data scientist · models you can explain",
    bio: "Turning messy logs into decisions. Care about evals more than demos.",
    location: "Boston, MA",
    githubUrl: "https://github.com/elena-vargas",
    linkedinUrl: "https://www.linkedin.com/in/elena-vargas-ds",
    twitterUrl: "https://x.com/elenavargasds",
    websiteUrl: "https://elenavargas.example",
    characterOffset: 8,
  },
  "designer@uiux.com": {
    displayName: "Jules Ortega",
    headline: "UI/UX designer · clarity over chrome",
    bio: "Prototypes, critique, and craft. I obsess over empty states and first-run moments.",
    location: "Los Angeles, CA",
    githubUrl: "https://github.com/jules-ortega",
    linkedinUrl: "https://www.linkedin.com/in/jules-ortega",
    twitterUrl: "https://x.com/julesux",
    websiteUrl: "https://julesortega.example",
    characterOffset: 9,
  },
  "tester@test.com": {
    displayName: "Sam Okada",
    headline: "QA engineer · automation & edge cases",
    bio: "If it can flake, I’ll find it. Building confidence into every release.",
    location: "Minneapolis, MN",
    githubUrl: "https://github.com/sam-okada",
    linkedinUrl: "https://www.linkedin.com/in/sam-okada",
    twitterUrl: null,
    websiteUrl: "https://samokada.example",
    characterOffset: 10,
  },
  "ai@ml.com": {
    displayName: "Priya Malhotra",
    headline: "ML engineer · applied AI",
    bio: "Practical models, careful evals, and docs that a future teammate can trust.",
    location: "New York, NY",
    githubUrl: "https://github.com/priya-malhotra",
    linkedinUrl: "https://www.linkedin.com/in/priya-malhotra-ml",
    twitterUrl: "https://x.com/priyaml",
    websiteUrl: null,
    characterOffset: 11,
  },
  "manager@pm.com": {
    displayName: "Morgan Lee",
    headline: "Product manager · shipping with empathy",
    bio: "Roadmaps, tradeoffs, and writing that keeps engineers and users aligned.",
    location: "Remote · NYC",
    githubUrl: "https://github.com/morgan-lee-pm",
    linkedinUrl: "https://www.linkedin.com/in/morgan-lee-pm",
    twitterUrl: "https://x.com/morganleepm",
    websiteUrl: "https://morganlee.example",
    characterOffset: 12,
  },
  // Demo users — keep names from demo-feed, ensure characters + any gaps
  "demo+maya@get.local": {
    displayName: "Maya Chen",
    headline: "Staff engineer at Northwind · React platform",
    bio: "Shipping design systems and performance budgets. I write down the bugs I keep re-learning so the next teammate doesn’t.",
    location: "Seattle, WA",
    githubUrl: "https://github.com/demo-maya",
    linkedinUrl: "https://www.linkedin.com/in/demo-maya",
    twitterUrl: "https://x.com/demo_maya",
    websiteUrl: "https://maya.dev.example",
    characterOffset: 21,
  },
  "demo+jordan@get.local": {
    displayName: "Jordan Lee",
    headline: "Backend lead · APIs, Postgres, and boring reliability",
    bio: "Observability first. I care about indexes, timeouts, and emails that don’t wake people up at 2am.",
    location: "Austin, TX",
    githubUrl: "https://github.com/demo-jordan",
    linkedinUrl: "https://www.linkedin.com/in/demo-jordan",
    twitterUrl: "https://x.com/demo_jordan",
    websiteUrl: null,
    characterOffset: 22,
  },
  "demo+samira@get.local": {
    displayName: "Samira Okonkwo",
    headline: "Frontend engineer · accessibility & CSS architecture",
    bio: "Making interfaces usable without a mouse. Prefer fewer abstractions and more readable markup.",
    location: "Toronto, ON",
    githubUrl: "https://github.com/demo-samira",
    linkedinUrl: "https://www.linkedin.com/in/demo-samira",
    twitterUrl: null,
    websiteUrl: "https://samira.codes.example",
    characterOffset: 23,
  },
  "demo+alex@get.local": {
    displayName: "Alex Rivera",
    headline: "Software engineer · algorithms & interview prep",
    bio: "Teaching patterns with plain language. If it only works on a whiteboard, it isn’t done.",
    location: "Chicago, IL",
    githubUrl: "https://github.com/demo-alex",
    linkedinUrl: null,
    twitterUrl: "https://x.com/demo_alex",
    websiteUrl: "https://alexrivera.example",
    characterOffset: 24,
  },
  "demo+priya@get.local": {
    displayName: "Priya Nair",
    headline: "Senior engineer at Lattice · GraphQL & DX",
    bio: "Schema design, Redux regrets, and tooling that makes PRs reviewable. Happy to talk testing strategy.",
    location: "San Francisco, CA",
    githubUrl: "https://github.com/demo-priya",
    linkedinUrl: "https://www.linkedin.com/in/demo-priya",
    twitterUrl: "https://x.com/demo_priya",
    websiteUrl: null,
    characterOffset: 25,
  },
  "demo+chris@get.local": {
    displayName: "Chris Nguyen",
    headline: "Security-minded full-stack · auth & Node",
    bio: "Threat models for product teams. I write about sessions, tokens, and the boring checks that stop most incidents.",
    location: "Remote · Denver, CO",
    githubUrl: "https://github.com/demo-chris",
    linkedinUrl: "https://www.linkedin.com/in/demo-chris",
    twitterUrl: "https://x.com/demo_chris",
    websiteUrl: "https://chrisnguyen.example",
    characterOffset: 26,
  },
};

const PROFILE_FIELDS = [
  "displayName",
  "headline",
  "bio",
  "location",
  "githubUrl",
  "linkedinUrl",
  "twitterUrl",
  "websiteUrl",
  "profilePic",
];

function fallbackProfile(user) {
  const name = humanize(user.userName);
  const topic = Array.isArray(user.topics) && user.topics[0] ? user.topics[0] : "software";
  return {
    displayName: name,
    headline: `Developer · ${topic}`,
    bio: `Sharing notes on ${topic} and whatever I’m learning this week.`,
    location: "Remote",
    githubUrl: `https://github.com/${user.userName}`,
    linkedinUrl: null,
    twitterUrl: null,
    websiteUrl: null,
    characterOffset: 40,
  };
}

function buildPatch(user) {
  const preset = BY_EMAIL[user.email] || fallbackProfile(user);
  const offset = preset.characterOffset || 0;
  const patch = {
    displayName: preset.displayName,
    headline: preset.headline,
    bio: preset.bio,
    location: preset.location,
    githubUrl: preset.githubUrl ?? null,
    linkedinUrl: preset.linkedinUrl ?? null,
    twitterUrl: preset.twitterUrl ?? null,
    websiteUrl: preset.websiteUrl ?? null,
    profilePic: characterFor(user.id, offset),
  };
  return patch;
}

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
    let updated = 0;
    let unchanged = 0;

    for (const user of users) {
      const patch = buildPatch(user);
      const changes = {};
      for (const field of PROFILE_FIELDS) {
        const next = patch[field];
        const prev = user[field];
        if ((next ?? null) !== (prev ?? null)) {
          changes[field] = next;
        }
      }
      if (Object.keys(changes).length === 0) {
        unchanged += 1;
        continue;
      }
      await user.update(changes, { hooks: false });
      updated += 1;
      console.log(`Updated ${user.userName} (${user.email})`);
    }

    console.log(
      `Enrich profiles complete. Updated ${updated}, unchanged ${unchanged}, total ${users.length}.`
    );
    console.log("Undo with: node seed/enrich-profiles-remove.js");
  } catch (error) {
    console.error("Enrich profiles failed:", error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();
