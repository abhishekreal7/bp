import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./style.css";
export const metadata = {
  title: "Bidapest · Publisher Studio",
  description: "Manage placement auctions, bids and embeds.",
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
