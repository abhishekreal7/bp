import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./style.css";
export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://bidapest.lol",
  ),
  title: "bidapest.lol — Put your product on top",
  description:
    "Bid to pin your SaaS, newsletter, or project at #1 until outbid.",
  openGraph: {
    siteName: "Bidapest",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "bidapest.lol — Pay-to-rank SaaS leaderboard",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/og-image.png"],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={GeistSans.variable + " " + GeistMono.variable}
      suppressHydrationWarning
    >
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.mode=localStorage.slotbidMode||'dark'}catch{}",
          }}
        />
        {children}
      </body>
    </html>
  );
}
