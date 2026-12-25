export type EditorialPost = {
  slug: string;
  title: string;
  body: string;
  more?: string;
  tag: "Spotlight" | "Guide" | "Digest";
  date: string;
  readTime: string;
  tone: "peach" | "sky" | "sage" | "sand" | "lavender";
  motif: "spotlight" | "launch" | "rank" | "digest";
  cover?: string;
  logo?: string;
  domain?: string;
  link?: { href: string; label: string; rel?: string };
};

export const editorialPosts: EditorialPost[] = [
  {
    slug: "buyerwatch-spotlight",
    title: "BuyerWatch: Find people looking for a tool like yours",
    body: "BuyerWatch finds conversations on Reddit, Bluesky, and X where people are asking for recommendations or looking for alternatives.",
    more: "If you sell a tool for collecting feedback on designs, look for questions like ‘How do you keep client comments in one place?’ Those threads tell you what people are trying to fix and what they’ve already tried. Read the full conversation before replying, and say you built the tool if you recommend it.",
    tag: "Spotlight",
    date: "2026-12-18",
    readTime: "2 min read",
    tone: "sky",
    motif: "spotlight",
    cover: "/founders/buyerwatch-spotlight.webp",
    logo: "/featured/buyerwatch-icon.png",
    domain: "buyerwatch.co",
    link: {
      href: "https://www.buyerwatch.co/?utm_source=bidapest&utm_medium=referral&utm_campaign=founder_newsletter",
      label: "Visit BuyerWatch",
      rel: "noopener sponsored",
    },
  },
  {
    slug: "ikerala-spotlight",
    title: "iKerala: Local news from across Kerala, in Malayalam",
    body: "Follow local stories from across Kerala in Malayalam on iKerala.",
    more: "A statewide headline only tells part of the story. If a development affects your area, look for coverage that names the town or district and explains what happened there. iKerala covers local stories in Malayalam for readers in Kerala and those following news from home while living elsewhere.",
    tag: "Spotlight",
    date: "2026-12-18",
    readTime: "2 min read",
    tone: "peach",
    motif: "spotlight",
    cover: "/founders/ikerala-spotlight.webp",
    logo: "https://ikerala.in/wp-content/uploads/2025/09/cropped-IMG_2289-1-1-192x192.png",
    domain: "ikerala.in",
    link: {
      href: "https://ikerala.in/?utm_source=bidapest&utm_medium=referral&utm_campaign=founder_newsletter",
      label: "Read iKerala",
      rel: "noopener sponsored",
    },
  },
  {
    slug: "write-a-launch-update",
    title: "What to write in your first launch update",
    body: "Open with what you shipped and who it helps. Give readers one concrete example they can try, then share the next thing you’re working on. If you’re looking for feedback, ask one specific question so readers know how to help.",
    tag: "Guide",
    date: "2026-12-17",
    readTime: "3 min read",
    tone: "sand",
    motif: "launch",
    cover: "/founders/write-a-launch-update.webp",
  },
  {
    slug: "make-your-listing-count",
    title: "Make your listing count beyond launch day",
    body: "Use a tagline that explains the job your product does, and send readers to a page where they can see it in action. Your product keeps its profile when its rank changes, so you can keep sharing the same link in future updates.",
    tag: "Guide",
    date: "2026-12-16",
    readTime: "3 min read",
    tone: "sage",
    motif: "rank",
    cover: "/founders/make-your-listing-count.webp",
    link: { href: "/directory", label: "Browse the product directory" },
  },
  {
    slug: "inside-the-weekly-digest",
    title: "What goes into the Monday digest",
    body: "The weekly digest rounds up products that reached #1 and newly published paid listings. When there’s something new to share, subscribers get an email on Monday. Past issues stay available on the site.",
    tag: "Digest",
    date: "2026-12-15",
    readTime: "2 min read",
    tone: "lavender",
    motif: "digest",
    cover: "/founders/inside-the-weekly-digest.webp",
    link: { href: "/digest", label: "Explore the Weekly Digest" },
  },
];
