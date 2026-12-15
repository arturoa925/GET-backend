/**
 * Add-only demo feed data for local development.
 * - Never syncs force / never deletes or updates existing rows
 * - Safe to re-run (skips users/posts/comments that already exist)
 * - Targets the local DB from get-backend/.env only
 *
 * Poll votes are client-side (localStorage). This seed embeds
 * seedTallies / seedResponses / seedRespondents in the poll JSON
 * so the feed can show plausible distributions before anyone votes.
 *
 * Comments have no parent_id in the schema — “threads” are simulated
 * as chronological back-and-forth between demo users on the same post.
 *
 * Run:  node seed/demo-feed.js
 * Undo: node seed/demo-feed-remove.js
 */

require("dotenv").config();

const { Users, Posts, Comments } = require("../models");
const sequelize = require("../config/connection");

const DEMO_TAG = "[demo]";
const DEMO_PASSWORD = "demo-pass-local-only";

/** Local character avatars (rendered in the frontend; no network). */
const character = (seed) => `character:${Number(seed) >>> 0}`;

function noteDoc({ layout = "standard", pages }) {
  const normalizedPages = pages.map((page, index) => ({
    id: page.id || `p${index + 1}`,
    title: page.title || "",
    blocks: page.blocks,
  }));
  return {
    v: 1,
    type: "note",
    layout,
    pages: normalizedPages,
    blocks: normalizedPages[0].blocks,
    poll: null,
  };
}

function pollDoc({
  question,
  pollType,
  options = [],
  layout = "standard",
  seedTallies,
  seedResponses,
  seedRespondents,
  maxRating = 5,
}) {
  const page = {
    id: "p1",
    title: "",
    blocks: [{ type: "paragraph", text: "" }],
  };
  return {
    v: 1,
    type: "poll",
    layout,
    pages: [page],
    blocks: page.blocks,
    poll: {
      question,
      pollType,
      allowMultiple: pollType === "multiple",
      options,
      maxRating,
      ...(seedTallies ? { seedTallies } : {}),
      ...(seedResponses ? { seedResponses } : {}),
      ...(seedRespondents != null ? { seedRespondents } : {}),
    },
  };
}

const DEMO_USERS = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    email: "demo+maya@get.local",
    userName: "demo_maya",
    password: DEMO_PASSWORD,
    profilePic: character(21),
    displayName: "Maya Chen",
    headline: "Staff engineer at Northwind · React platform",
    bio: "Shipping design systems and performance budgets. I write down the bugs I keep re-learning so the next teammate doesn’t.",
    location: "Seattle, WA",
    githubUrl: "https://github.com/demo-maya",
    linkedinUrl: "https://www.linkedin.com/in/demo-maya",
    twitterUrl: "https://x.com/demo_maya",
    websiteUrl: "https://maya.dev.example",
    topics: ["React", "TypeScript", "Testing", "Next.js", "Performance"],
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    email: "demo+jordan@get.local",
    userName: "demo_jordan",
    password: DEMO_PASSWORD,
    profilePic: character(22),
    displayName: "Jordan Lee",
    headline: "Backend lead · APIs, Postgres, and boring reliability",
    bio: "Observability first. I care about indexes, timeouts, and emails that don’t wake people up at 2am.",
    location: "Austin, TX",
    githubUrl: "https://github.com/demo-jordan",
    linkedinUrl: "https://www.linkedin.com/in/demo-jordan",
    twitterUrl: "https://x.com/demo_jordan",
    websiteUrl: null,
    topics: ["Node", "Express", "Postgres", "Web Security", "Observability"],
  },
  {
    id: "11111111-1111-4111-8111-111111111103",
    email: "demo+samira@get.local",
    userName: "demo_samira",
    password: DEMO_PASSWORD,
    profilePic: character(23),
    displayName: "Samira Okonkwo",
    headline: "Frontend engineer · accessibility & CSS architecture",
    bio: "Making interfaces usable without a mouse. Prefer fewer abstractions and more readable markup.",
    location: "Toronto, ON",
    githubUrl: "https://github.com/demo-samira",
    linkedinUrl: "https://www.linkedin.com/in/demo-samira",
    twitterUrl: null,
    websiteUrl: "https://samira.codes.example",
    topics: ["CSS", "HTML", "JavaScript", "Vue", "Accessibility"],
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    email: "demo+alex@get.local",
    userName: "demo_alex",
    password: DEMO_PASSWORD,
    profilePic: character(24),
    displayName: "Alex Rivera",
    headline: "Software engineer · algorithms & interview prep",
    bio: "Teaching patterns with plain language. If it only works on a whiteboard, it isn’t done.",
    location: "Chicago, IL",
    githubUrl: "https://github.com/demo-alex",
    linkedinUrl: null,
    twitterUrl: "https://x.com/demo_alex",
    websiteUrl: "https://alexrivera.example",
    topics: ["Python", "Algorithms", "Data Structures", "SQL", "Interviews"],
  },
  {
    id: "11111111-1111-4111-8111-111111111105",
    email: "demo+priya@get.local",
    userName: "demo_priya",
    password: DEMO_PASSWORD,
    profilePic: character(25),
    displayName: "Priya Nair",
    headline: "Senior engineer at Lattice · GraphQL & DX",
    bio: "Schema design, Redux regrets, and tooling that makes PRs reviewable. Happy to talk testing strategy.",
    location: "San Francisco, CA",
    githubUrl: "https://github.com/demo-priya",
    linkedinUrl: "https://www.linkedin.com/in/demo-priya",
    twitterUrl: "https://x.com/demo_priya",
    websiteUrl: null,
    topics: ["GraphQL", "Redux", "React", "Testing", "DX"],
  },
  {
    id: "11111111-1111-4111-8111-111111111106",
    email: "demo+chris@get.local",
    userName: "demo_chris",
    password: DEMO_PASSWORD,
    profilePic: character(26),
    displayName: "Chris Nguyen",
    headline: "Security-minded full-stack · auth & Node",
    bio: "Threat models for product teams. I write about sessions, tokens, and the boring checks that stop most incidents.",
    location: "Remote · Denver, CO",
    githubUrl: "https://github.com/demo-chris",
    linkedinUrl: "https://www.linkedin.com/in/demo-chris",
    twitterUrl: "https://x.com/demo_chris",
    websiteUrl: "https://chrisnguyen.example",
    topics: ["Node", "TypeScript", "Web Security", "Express", "Auth"],
  },
];

const PROFILE_SYNC_FIELDS = [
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
];

function daysAgo(days, hourOffset = 10) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hourOffset, (days * 17) % 60, 0, 0);
  return d;
}

function hoursAfter(base, hours) {
  return new Date(base.getTime() + hours * 60 * 60 * 1000);
}

function buildPosts(userIds) {
  const [maya, jordan, samira, alex, priya, chris] = userIds;

  return [
    {
      user_id: maya,
      date: daysAgo(1, 9),
      title: `${DEMO_TAG} useEffect cleanup still bites me`,
      likes: 34,
      dislikes: 2,
      topics: ["React", "JavaScript", "Performance"],
      content: noteDoc({
        layout: "standard",
        pages: [
          {
            blocks: [
              {
                type: "paragraph",
                text: "Forgot a cleanup on a websocket subscription and watched the tab open three sockets after a Fast Refresh remount. The bug only showed up after I left the page open through two HMR cycles.",
              },
              {
                type: "heading",
                level: 2,
                text: "The pattern I keep forgetting",
              },
              {
                type: "code",
                text: `useEffect(() => {
  const socket = connect(roomId);
  socket.on("message", onMessage);
  return () => {
    socket.off("message", onMessage);
    socket.close();
  };
}, [roomId]);`,
              },
              {
                type: "paragraph",
                text: "Rule on the sticky note: if you subscribe in an effect, unsubscribe in the return. Same for `setInterval`, `addEventListener`, and `AbortController`.",
              },
              {
                type: "list",
                ordered: false,
                items: [
                  "Abort in-flight fetches when deps change",
                  "Close sockets / EventSource on unmount",
                  "Don’t close over a stale callback — wrap handlers or deps carefully",
                ],
              },
            ],
          },
        ],
      }),
      comments: [
        {
          user_id: jordan,
          hours: 2,
          likes: 8,
          content:
            "We hit the same thing with Server-Sent Events. Do you wrap the handler in useEffectEvent so the socket identity stays stable?",
        },
        {
          user_id: maya,
          hours: 3.5,
          likes: 5,
          content:
            "@demo_jordan yes — effect owns the subscription, useEffectEvent owns the latest handler. That split finally made the lint happy too.",
        },
        {
          user_id: priya,
          hours: 5,
          likes: 3,
          content:
            "Worth pairing with React Query’s abort signal for HTTP. I’ve started treating “cleanup missing” as a PR checklist item.",
        },
        {
          user_id: chris,
          hours: 8,
          likes: 2,
          content:
            "Question: how are you asserting this in tests? We spy on close() and assert it ran after unmount.",
        },
        {
          user_id: maya,
          hours: 10,
          likes: 4,
          content:
            "@demo_chris exactly — renderHook → unmount → expect(socket.close).toHaveBeenCalled(). Cheap insurance.",
        },
      ],
    },
    {
      user_id: jordan,
      date: daysAgo(2, 14),
      title: `${DEMO_TAG} Tiny Express middleware that saved our logs`,
      likes: 27,
      dislikes: 1,
      topics: ["Node", "Express", "Observability"],
      content: noteDoc({
        layout: "compact",
        pages: [
          {
            blocks: [
              {
                type: "paragraph",
                text: "We stamp every request with a short `requestId` and pass it into logger child bindings. Debugging a single 500 became a one-line grep instead of a scavenger hunt across three services.",
              },
              {
                type: "code",
                text: `app.use((req, res, next) => {
  req.id = req.headers["x-request-id"] || crypto.randomUUID();
  res.setHeader("x-request-id", req.id);
  req.log = logger.child({ requestId: req.id });
  next();
});`,
              },
              {
                type: "paragraph",
                text: "Propagate the same header downstream. If the mobile client already sends one, keep it — correlation across hops matters more than minting a new UUID every time.",
              },
            ],
          },
        ],
      }),
      comments: [
        {
          user_id: chris,
          hours: 1,
          likes: 6,
          content:
            "Do you also put requestId on error responses in the body, or only headers?",
        },
        {
          user_id: jordan,
          hours: 2,
          likes: 4,
          content:
            "@demo_chris both. Support can read it from the JSON error payload when they can’t see response headers in a screenshot.",
        },
        {
          user_id: samira,
          hours: 6,
          likes: 2,
          content:
            "This pairs nicely with a tiny “copy request id” button in the admin UI when something fails.",
        },
      ],
    },
    {
      user_id: samira,
      date: daysAgo(3, 11),
      title: `${DEMO_TAG} Fluid type that still feels designed`,
      likes: 41,
      dislikes: 3,
      topics: ["CSS", "HTML", "Accessibility"],
      content: noteDoc({
        layout: "spotlight",
        pages: [
          {
            blocks: [
              {
                type: "heading",
                level: 2,
                text: "Clamp, don’t guess breakpoints",
              },
              {
                type: "paragraph",
                text: "I’ve been using `font-size: clamp(1rem, 0.9rem + 0.4vw, 1.25rem)` for body copy. It keeps long-form readable on a phone without jumping at 768px.",
              },
              {
                type: "list",
                ordered: false,
                items: [
                  "Pick a min that works at 320px",
                  "Pick a max that still feels calm on desktop",
                  "Let the viewport own the middle",
                  "Check line length — fluid type without a measure still reads badly",
                ],
              },
              {
                type: "paragraph",
                text: "I still set explicit sizes for UI chrome (nav, buttons). Fluid type is for reading, not for every label in the app.",
              },
            ],
          },
        ],
      }),
      comments: [
        {
          user_id: maya,
          hours: 4,
          likes: 7,
          content:
            "Curious — do you fluid the heading scale too, or only body? Our H1 got huge on ultrawides.",
        },
        {
          user_id: samira,
          hours: 5,
          likes: 5,
          content:
            "@demo_maya headings get a tighter clamp and a hard max. Body can breathe; display type needs a ceiling.",
        },
        {
          user_id: alex,
          hours: 12,
          likes: 1,
          content: "Bookmarked. This is the first clamp recipe that doesn’t feel hand-wavy.",
        },
      ],
    },
    {
      user_id: alex,
      date: daysAgo(5, 16),
      title: `${DEMO_TAG} Two-pointer notes from today’s interview drill`,
      likes: 52,
      dislikes: 4,
      topics: ["Algorithms", "Python", "Interviews"],
      content: noteDoc({
        layout: "article",
        pages: [
          {
            blocks: [
              {
                type: "heading",
                level: 2,
                text: "When the array is sorted",
              },
              {
                type: "paragraph",
                text: "Most “pair with target sum” problems collapse once you remember the array is sorted. Left and right pointers move based on whether the sum is too small or too large.",
              },
              {
                type: "code",
                text: `def two_sum_sorted(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        total = nums[lo] + nums[hi]
        if total == target:
            return [lo, hi]
        if total < target:
            lo += 1
        else:
            hi -= 1
    return []`,
              },
              {
                type: "heading",
                level: 3,
                text: "What I say out loud",
              },
              {
                type: "paragraph",
                text: "Invariant first: everything left of `lo` is too small to help; everything right of `hi` is too large. Then the code almost writes itself.",
              },
              {
                type: "list",
                ordered: true,
                items: [
                  "State the invariant before coding",
                  "Handle empty / single-element inputs",
                  "Ask about duplicates before claiming O(n)",
                ],
              },
            ],
          },
        ],
      }),
      comments: [
        {
          user_id: priya,
          hours: 3,
          likes: 9,
          content:
            "Do interviewers still accept the hash-map O(n) version when the prompt doesn’t say sorted?",
        },
        {
          user_id: alex,
          hours: 4,
          likes: 6,
          content:
            "@demo_priya yes — lead with hash map, then offer two-pointer if they mention sorted or want O(1) extra space.",
        },
        {
          user_id: jordan,
          hours: 9,
          likes: 3,
          content:
            "The “say the invariant out loud” tip is underrated. I’ve stalled less since I started doing that.",
        },
        {
          user_id: chris,
          hours: 20,
          likes: 2,
          content: "Any good follow-up questions you ask the interviewer here?",
        },
        {
          user_id: alex,
          hours: 22,
          likes: 4,
          content:
            "@demo_chris “Can the array have negatives?” and “Should I return indices or values?” — both change the solution.",
        },
      ],
    },
    {
      user_id: priya,
      date: daysAgo(7, 10),
      title: `${DEMO_TAG} Redux Toolkit slices I actually keep`,
      likes: 29,
      dislikes: 5,
      topics: ["Redux", "React", "TypeScript", "DX"],
      content: noteDoc({
        layout: "page",
        pages: [
          {
            title: "Why RTK",
            blocks: [
              {
                type: "paragraph",
                text: "I stopped hand-rolling action type strings. `createSlice` plus typed hooks is enough for most product screens — and the Immersive Update complaints mostly go away.",
              },
            ],
          },
          {
            title: "Loading flags",
            blocks: [
              {
                type: "paragraph",
                text: "Put `status: 'idle' | 'loading' | 'succeeded' | 'failed'` on the slice, not a pile of booleans. UI code gets simpler overnight.",
              },
              {
                type: "list",
                ordered: true,
                items: [
                  "idle → show empty or cached data",
                  "loading → skeleton, not a blank page",
                  "failed → inline retry, not a toast that disappears",
                ],
              },
              {
                type: "code",
                text: `extraReducers: (builder) => {
  builder
    .addCase(fetchFeed.pending, (state) => {
      state.status = "loading";
    })
    .addCase(fetchFeed.fulfilled, (state, action) => {
      state.status = "succeeded";
      state.items = action.payload;
    })
    .addCase(fetchFeed.rejected, (state, action) => {
      state.status = "failed";
      state.error = action.error.message;
    });
}`,
              },
            ],
          },
          {
            title: "What I skip",
            blocks: [
              {
                type: "paragraph",
                text: "Server cache that React Query already owns. If the server is the source of truth, I don’t mirror every list into Redux anymore.",
              },
            ],
          },
        ],
      }),
      comments: [
        {
          user_id: maya,
          hours: 6,
          likes: 4,
          content:
            "Where’s the line for you — auth session in Redux, or everything server-ish in RQ?",
        },
        {
          user_id: priya,
          hours: 8,
          likes: 7,
          content:
            "@demo_maya session + UI prefs in Redux; lists, detail views, and mutations in React Query. Crossing that line is what made our store balloon last year.",
        },
      ],
    },
    {
      user_id: chris,
      date: daysAgo(8, 15),
      title: `${DEMO_TAG} Threat modeling a login form in 20 minutes`,
      likes: 38,
      dislikes: 1,
      topics: ["Web Security", "Node", "Auth"],
      content: noteDoc({
        layout: "standard",
        pages: [
          {
            title: "Assets",
            blocks: [
              {
                type: "paragraph",
                text: "Session cookies, password reset tokens, and the rate-limit counters. Name them before you talk mitigations — otherwise the meeting turns into a laundry list of buzzwords.",
              },
            ],
          },
          {
            title: "Likely abuse",
            blocks: [
              {
                type: "list",
                ordered: false,
                items: [
                  "Credential stuffing against /login",
                  "Reset-token guessing if tokens are short or predictable",
                  "User enumeration via different error copy",
                  "Session fixation if you don’t rotate on login",
                ],
              },
            ],
          },
          {
            title: "Minimum bar",
            blocks: [
              {
                type: "paragraph",
                text: "HttpOnly + Secure + SameSite cookies, constant-time password compare, generic errors (“invalid credentials”), and a hard rate limit keyed by IP **and** account.",
              },
            ],
          },
        ],
      }),
      comments: [
        {
          user_id: jordan,
          hours: 2,
          likes: 11,
          content:
            "We still leak enumeration on the signup path (“email already registered”). Fixing login copy isn’t enough if signup tells the truth.",
        },
        {
          user_id: chris,
          hours: 3,
          likes: 5,
          content:
            "@demo_jordan painful but true. We’re moving signup to “if this email exists we’ll send a link” for both new and existing.",
        },
        {
          user_id: samira,
          hours: 14,
          likes: 2,
          content: "Any opinions on passkeys as the default next year?",
        },
        {
          user_id: chris,
          hours: 16,
          likes: 3,
          content:
            "@demo_samira offer passkeys, keep password+TOTP as fallback. Don’t force a cliff.",
        },
      ],
    },
    {
      user_id: maya,
      date: daysAgo(10, 12),
      title: `${DEMO_TAG} Shipping a tiny design-token pass`,
      likes: 18,
      dislikes: 0,
      topics: ["CSS", "React", "DX"],
      content: noteDoc({
        layout: "compact",
        pages: [
          {
            blocks: [
              {
                type: "paragraph",
                text: "Replaced three near-identical grays with `--color-line` and `--color-muted`. The diff looked boring; the UI finally felt intentional.",
              },
              {
                type: "list",
                ordered: false,
                items: [
                  "`--color-ink` / `--color-muted` for text",
                  "`--color-line` for hairlines only",
                  "`--color-accent` for one interactive accent — not three",
                ],
              },
              {
                type: "paragraph",
                text: "Opinion: if a new gray appears in a PR, it needs a one-line justification or it gets remapped to an existing token.",
              },
            ],
          },
        ],
      }),
      comments: [
        {
          user_id: samira,
          hours: 5,
          likes: 4,
          content: "Yes. Token discipline beats another “slightly warmer gray.”",
        },
      ],
    },
    {
      user_id: jordan,
      date: daysAgo(12, 9),
      title: `${DEMO_TAG} Postgres indexes we added after a slow dashboard`,
      likes: 47,
      dislikes: 2,
      topics: ["SQL", "Postgres", "Node", "Performance"],
      content: noteDoc({
        layout: "article",
        pages: [
          {
            blocks: [
              {
                type: "paragraph",
                text: "The feed query filtered by `user_id` and sorted by `created_at`. Without a composite index it was fine at 1k rows and painful at 80k.",
              },
              {
                type: "code",
                text: `CREATE INDEX CONCURRENTLY posts_user_created_idx
  ON posts (user_id, created_at DESC);`,
              },
              {
                type: "paragraph",
                text: "That cut p95 from ~900ms to ~40ms on staging. Measure first (`EXPLAIN (ANALYZE, BUFFERS)`), then index the exact filter+sort shape you ship — not every column that “might help.”",
              },
              {
                type: "list",
                ordered: false,
                items: [
                  "Partial indexes for soft-delete (`WHERE deleted_at IS NULL`)",
                  "Avoid indexing low-cardinality flags alone",
                  "Re-check after the query shape changes in a refactor",
                ],
              },
            ],
          },
        ],
      }),
      comments: [
        {
          user_id: alex,
          hours: 4,
          likes: 8,
          content:
            "Did you try a covering index, or was the composite enough once the sort matched?",
        },
        {
          user_id: jordan,
          hours: 6,
          likes: 5,
          content:
            "@demo_alex composite was enough. Covering helped a reporting query later, but the feed didn’t need INCLUDE columns.",
        },
        {
          user_id: priya,
          hours: 18,
          likes: 2,
          content: "CONCURRENTLY in a migration is a good call — we locked prod once. Never again.",
        },
      ],
    },
    {
      user_id: jordan,
      date: daysAgo(14, 17),
      title: `${DEMO_TAG} GraphQL when the client keeps asking for shapes`,
      likes: 33,
      dislikes: 6,
      topics: ["GraphQL", "Node", "TypeScript"],
      content: noteDoc({
        layout: "spotlight",
        pages: [
          {
            blocks: [
              {
                type: "paragraph",
                text: "REST was fine until mobile, web, and an admin panel each wanted a different nest of fields. GraphQL didn’t remove complexity — it moved the contract to a place we could type once.",
              },
              {
                type: "paragraph",
                text: "Still: start with a small schema. Persisted queries + depth limits before you open the playground to the world.",
              },
              {
                type: "list",
                ordered: true,
                items: [
                  "Ship 5–10 queries the product actually uses",
                  "Add persisted queries for production clients",
                  "Turn on depth / complexity limits day one",
                  "Generate types from the schema — don’t hand-roll them",
                ],
              },
            ],
          },
        ],
      }),
      comments: [
        {
          user_id: priya,
          hours: 7,
          likes: 6,
          content:
            "We regretted exposing the full schema publicly. Persisted queries should have been week one, not month four.",
        },
        {
          user_id: maya,
          hours: 11,
          likes: 3,
          content: "How are you handling N+1 these days — DataLoader still?",
        },
        {
          user_id: jordan,
          hours: 13,
          likes: 4,
          content:
            "@demo_maya DataLoader for DB, plus a few batched SQL views for the hot paths. Not every field deserves a loader.",
        },
      ],
    },
    {
      user_id: samira,
      date: daysAgo(16, 13),
      title: `${DEMO_TAG} Accessible focus rings without looking loud`,
      likes: 36,
      dislikes: 1,
      topics: ["CSS", "HTML", "Accessibility", "JavaScript"],
      content: noteDoc({
        layout: "standard",
        pages: [
          {
            blocks: [
              {
                type: "paragraph",
                text: "`outline: none` without a replacement is still a bug. We use a 2px ring in the brand accent with offset so it doesn’t collide with borders — visible for keyboard users, quiet for mouse users via `:focus-visible`.",
              },
              {
                type: "code",
                text: `.btn:focus {
  outline: none;
}
.btn:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}`,
              },
              {
                type: "paragraph",
                text: "Test with keyboard only for ten minutes. If you lose the caret, the ring isn’t strong enough.",
              },
            ],
          },
        ],
      }),
      comments: [
        {
          user_id: maya,
          hours: 3,
          likes: 5,
          content: "We had a custom ring that disappeared on dark mode. Tokens again.",
        },
        {
          user_id: samira,
          hours: 4,
          likes: 2,
          content:
            "@demo_maya use a token that flips with color-scheme, not a hard-coded hex.",
        },
      ],
    },
    {
      user_id: alex,
      date: daysAgo(18, 11),
      title: `${DEMO_TAG} SQL anti-patterns I keep seeing in code review`,
      likes: 44,
      dislikes: 3,
      topics: ["SQL", "Postgres", "Data Structures"],
      content: noteDoc({
        layout: "article",
        pages: [
          {
            blocks: [
              {
                type: "heading",
                level: 2,
                text: "SELECT * in app code",
              },
              {
                type: "paragraph",
                text: "Fine for exploration. Wrong for a hot path that only needs `id, title, created_at`. Wider rows thrash the buffer cache and break when someone adds a fat JSON column later.",
              },
              {
                type: "heading",
                level: 2,
                text: "OR across indexed columns",
              },
              {
                type: "paragraph",
                text: "`WHERE a = $1 OR b = $2` often refuses a clean index plan. Prefer `UNION ALL` of two indexed seeks when the table is large.",
              },
              {
                type: "list",
                ordered: false,
                items: [
                  "Prefer EXISTS over IN (subquery) for large sets",
                  "Don’t wrap indexed columns in functions (`DATE(created_at)`)",
                  "Pagination with OFFSET gets sad past a few pages — keyset instead",
                ],
              },
            ],
          },
        ],
      }),
      comments: [
        {
          user_id: jordan,
          hours: 8,
          likes: 7,
          content:
            "Keyset pagination is the one I wish we’d adopted earlier. OFFSET 100000 is a silent performance tax.",
        },
        {
          user_id: alex,
          hours: 10,
          likes: 3,
          content:
            "@demo_jordan `(created_at, id) < ($cursor_ts, $cursor_id)` and a matching index. Boring, fast.",
        },
      ],
    },
    // Polls with seeded display distributions (votes themselves stay in localStorage)
    {
      user_id: priya,
      date: daysAgo(2, 19),
      title: `${DEMO_TAG} Which test runner are you on in 2026?`,
      likes: 31,
      dislikes: 2,
      topics: ["Testing", "JavaScript", "DX"],
      content: pollDoc({
        question: "Primary JS test runner on your team right now?",
        pollType: "single",
        options: [
          { id: "opt1", label: "Vitest" },
          { id: "opt2", label: "Jest" },
          { id: "opt3", label: "Node test runner" },
          { id: "opt4", label: "Something else" },
        ],
        seedTallies: { opt1: 48, opt2: 29, opt3: 14, opt4: 7 },
      }),
      comments: [
        {
          user_id: maya,
          hours: 1,
          likes: 6,
          content:
            "Vitest for Vite apps, Jest still wins in a few legacy CRA islands. Curious how many “something else” are Playwright component tests.",
        },
        {
          user_id: chris,
          hours: 5,
          likes: 2,
          content: "Node’s runner is fine for pure backend packages. Agree Vitest for UI.",
        },
      ],
    },
    {
      user_id: chris,
      date: daysAgo(4, 8),
      title: `${DEMO_TAG} What belongs in your API checklist?`,
      likes: 22,
      dislikes: 0,
      topics: ["Web Security", "Node", "Express", "Auth"],
      content: pollDoc({
        question:
          "Which items are on your PR checklist for new endpoints? (pick all that apply)",
        pollType: "multiple",
        options: [
          { id: "opt1", label: "Auth / authz covered" },
          { id: "opt2", label: "Input validation" },
          { id: "opt3", label: "Rate limiting" },
          { id: "opt4", label: "Structured logging" },
          { id: "opt5", label: "OpenAPI / docs updated" },
        ],
        seedTallies: {
          opt1: 52,
          opt2: 49,
          opt3: 21,
          opt4: 33,
          opt5: 18,
        },
        seedRespondents: 55,
      }),
      comments: [
        {
          user_id: jordan,
          hours: 3,
          likes: 5,
          content:
            "Rate limiting is the one we still forget until an incident. Should be default middleware, not a checklist hope.",
        },
        {
          user_id: priya,
          hours: 9,
          likes: 1,
          content: "OpenAPI last is how docs rot. We generate from zod now.",
        },
      ],
    },
    {
      user_id: samira,
      date: daysAgo(6, 18),
      title: `${DEMO_TAG} Rate this week’s docs experience`,
      likes: 19,
      dislikes: 2,
      topics: ["DX", "Testing", "JavaScript"],
      content: pollDoc({
        question: "How clear were the internal docs you used this week?",
        pollType: "rating",
        seedTallies: { 1: 2, 2: 5, 3: 14, 4: 28, 5: 11 },
      }),
      comments: [
        {
          user_id: alex,
          hours: 2,
          likes: 3,
          content: "Mostly 3s and 4s matches our reality — fine until you need an edge case.",
        },
      ],
    },
    {
      user_id: alex,
      date: daysAgo(9, 20),
      title: `${DEMO_TAG} Should interviews include a take-home?`,
      likes: 58,
      dislikes: 11,
      topics: ["Interviews", "Algorithms", "Testing"],
      content: pollDoc({
        question:
          "Do you prefer a take-home coding exercise over a live whiteboard?",
        pollType: "yesno",
        options: [
          { id: "yes", label: "Yes" },
          { id: "no", label: "No" },
        ],
        seedTallies: { yes: 67, no: 41 },
      }),
      comments: [
        {
          user_id: maya,
          hours: 4,
          likes: 12,
          content:
            "Take-home, but capped at 2 hours with a clear rubric. Unpaid weekend projects are a hard no.",
        },
        {
          user_id: jordan,
          hours: 6,
          likes: 8,
          content:
            "@demo_maya agreed. Live pairing on a small bugfix is my favorite middle ground.",
        },
        {
          user_id: chris,
          hours: 12,
          likes: 4,
          content:
            "Whiteboards still test narration under stress, which matters for on-call. Just don’t ask people to invent Red-Black trees from memory.",
        },
        {
          user_id: alex,
          hours: 14,
          likes: 5,
          content:
            "@demo_chris fair — we replaced puzzles with “explain this failing test and fix it.”",
        },
      ],
    },
    {
      user_id: maya,
      date: daysAgo(11, 7),
      title: `${DEMO_TAG} One sentence: what made your last deploy calm?`,
      likes: 24,
      dislikes: 0,
      topics: ["React", "Node", "Testing", "Observability"],
      content: pollDoc({
        question: "What is one habit that made your last deploy feel calm?",
        pollType: "text",
        seedResponses: [
          "Feature flag so we could dark-launch first",
          "Migration ran expand/contract, not a big bang",
          "Canary on 5% with an auto-rollback alarm",
          "Checklist that includes “who is watching Slack?”",
          "Staging replay of yesterday’s traffic shape",
        ],
      }),
      comments: [
        {
          user_id: jordan,
          hours: 5,
          likes: 4,
          content: "Feature flags + a named deploy buddy. Never ship alone on a Friday.",
        },
        {
          user_id: priya,
          hours: 15,
          likes: 2,
          content: "Expand/contract migrations changed our lives. Schema changes stopped being scary.",
        },
      ],
    },
    {
      user_id: priya,
      date: daysAgo(19, 15),
      title: `${DEMO_TAG} Component tests vs page tests — where do you draw the line?`,
      likes: 26,
      dislikes: 4,
      topics: ["Testing", "React", "DX"],
      content: noteDoc({
        layout: "standard",
        pages: [
          {
            blocks: [
              {
                type: "paragraph",
                text: "I want fast feedback on components and confidence on journeys. That usually means RTL for interactions inside a boundary, and a thin Playwright suite for the money paths.",
              },
              {
                type: "list",
                ordered: false,
                items: [
                  "Unit/component: pure logic, edge states, a11y roles",
                  "Integration: a screen with mocked network",
                  "E2E: login → create → share — maybe five of these, not fifty",
                ],
              },
              {
                type: "paragraph",
                text: "Opinionated take: if a Playwright test is asserting CSS class names, it should probably be an RTL test instead.",
              },
            ],
          },
        ],
      }),
      comments: [
        {
          user_id: maya,
          hours: 6,
          likes: 5,
          content:
            "How do you keep the Playwright suite from becoming the place every bug regresses to?",
        },
        {
          user_id: priya,
          hours: 8,
          likes: 6,
          content:
            "@demo_maya ownership — each flake has a named owner for the week, and we delete tests that only assert styling.",
        },
        {
          user_id: samira,
          hours: 20,
          likes: 1,
          content: "The “five money paths” rule is going on our wiki.",
        },
      ],
    },
  ];
}

async function ensureUsers() {
  const ids = [];
  const byEmail = {};
  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const user of DEMO_USERS) {
    const existing = await Users.findOne({ where: { email: user.email } });
    if (existing) {
      const patch = {};
      for (const field of PROFILE_SYNC_FIELDS) {
        const next = user[field];
        const prev = existing[field];
        const changed =
          Array.isArray(next) || Array.isArray(prev)
            ? JSON.stringify(next || null) !== JSON.stringify(prev || null)
            : (next ?? null) !== (prev ?? null);
        if (changed) {
          patch[field] = next;
        }
      }
      if (Object.keys(patch).length > 0) {
        // Skip afterUpdate email hooks when refreshing local demo profiles.
        await existing.update(patch, { hooks: false });
        updated += 1;
      } else {
        skipped += 1;
      }
      ids.push(existing.id);
      byEmail[user.email] = existing.id;
      continue;
    }

    const row = await Users.create(user, { individualHooks: true });
    ids.push(row.id);
    byEmail[user.email] = row.id;
    created += 1;
  }

  return { ids, byEmail, created, updated, skipped };
}

async function ensurePosts(userIds) {
  let created = 0;
  let skipped = 0;
  const specs = buildPosts(userIds);
  const byTitle = {};

  for (const spec of specs) {
    const existing = await Posts.findOne({ where: { title: spec.title } });
    if (existing) {
      byTitle[spec.title] = existing;
      skipped += 1;
      continue;
    }

    const row = await Posts.create({
      date: spec.date,
      createdAt: spec.date,
      updatedAt: spec.date,
      title: spec.title,
      content: JSON.stringify(spec.content),
      likes: spec.likes,
      dislikes: spec.dislikes,
      topics: spec.topics,
      user_id: spec.user_id,
    });
    byTitle[spec.title] = row;
    created += 1;
  }

  return { created, skipped, planned: specs.length, specs, byTitle };
}

async function ensureComments(specs, byTitle) {
  let created = 0;
  let skipped = 0;
  let planned = 0;

  for (const spec of specs) {
    const post = byTitle[spec.title];
    if (!post || !Array.isArray(spec.comments) || !spec.comments.length) {
      continue;
    }

    for (const comment of spec.comments) {
      planned += 1;
      const date = hoursAfter(spec.date, comment.hours || 1);
      const existing = await Comments.findOne({
        where: {
          post_id: post.id,
          user_id: comment.user_id,
          content: comment.content,
        },
      });
      if (existing) {
        skipped += 1;
        continue;
      }

      await Comments.create({
        post_id: post.id,
        user_id: comment.user_id,
        content: comment.content,
        likes: comment.likes ?? 0,
        date,
        createdAt: date,
        updatedAt: date,
      });
      created += 1;
    }
  }

  return { created, skipped, planned };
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
    const users = await ensureUsers();
    const posts = await ensurePosts(users.ids);
    const comments = await ensureComments(posts.specs, posts.byTitle);

    console.log("Demo feed seed complete (add-only).");
    console.log(
      `Users: created ${users.created}, updated ${users.updated}, unchanged ${users.skipped}`
    );
    console.log(
      `Posts: created ${posts.created}, already present ${posts.skipped}, planned ${posts.planned}`
    );
    console.log(
      `Comments: created ${comments.created}, already present ${comments.skipped}, planned ${comments.planned}`
    );
    console.log(`Titles are prefixed with ${DEMO_TAG}.`);
    console.log(
      "Note: poll vote tallies are display seed data in post JSON; live votes stay in browser localStorage."
    );
    console.log(
      "Note: comments have no parent_id — seeded exchanges are flat chronological replies."
    );
    console.log("Remove with: node seed/demo-feed-remove.js");
  } catch (error) {
    console.error("Demo feed seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();
