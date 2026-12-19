import { directorySpotlights, featuredSites } from "./featured";

export const spotlights = [
  {
    slug: "buyerwatch-spotlight",
    product: featuredSites[0],
    title: "How to find buyers asking for a tool like yours",
    description:
      "Use BuyerWatch to find buyer-intent conversations on Reddit, Bluesky, and X, then join the threads where you can give a useful answer.",
    cta: "Find conversations with BuyerWatch",
    sections: [
      {
        heading: "Start with one problem customers already talk about",
        body: "Write down a problem your product solves in the words a customer would use. Someone looking for design feedback might ask, “What do you use to collect comments on mockups?” That question tells you more about what they need than a mention of “design tools” alone. BuyerWatch helps surface conversations like these on Reddit, Bluesky, and X.",
      },
      {
        heading: "Look for a decision you can help with",
        body: "Pay attention to requests for recommendations, alternatives, or a way around a specific limitation. Read the full thread before joining. If you have firsthand advice, share it and disclose your connection if you mention your product. A reply that solves part of the problem gives someone a reason to visit.",
      },
    ],
  },
  {
    slug: "ikerala-spotlight",
    product: directorySpotlights[0],
    title: "Where to read local Kerala news in Malayalam",
    description:
      "Explore iKerala for Malayalam news and local coverage from across Kerala. Start with the place or story you want to follow.",
    cta: "Read the latest news on iKerala",
    sections: [
      {
        heading: "Follow the stories closest to you",
        body: "When a statewide headline affects your area, start with coverage that names the town or district and explains what happened there. iKerala publishes local news from across Kerala in Malayalam, so readers can follow stories from home or stay connected while living elsewhere.",
      },
      {
        lang: "ml",
        heading: "കേരളത്തിലെ പ്രാദേശിക വാർത്തകൾ മലയാളത്തിൽ",
        body: "നിങ്ങളുടെ നാട്ടിലെയും കേരളത്തിലെ മറ്റു പ്രദേശങ്ങളിലെയും വാർത്തകൾ മലയാളത്തിൽ വായിക്കാൻ iKerala സന്ദർശിക്കാം. നിങ്ങൾ പിന്തുടരുന്ന സ്ഥലത്തെ വാർത്തകൾ നോക്കൂ.",
      },
    ],
  },
];

export function spotlightPath(slug: string) {
  return `/founders/${slug}`;
}

export function spotlightDestination(post: (typeof spotlights)[number]) {
  const url = new URL(post.product.url);
  url.searchParams.set("utm_source", "bidapest");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", "founder_newsletter");
  url.searchParams.set("utm_content", post.slug);
  return url.href;
}
