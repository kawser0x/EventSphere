import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { SiteFrame } from "@/components/layout/site-frame";
import { getSession } from "@/lib/auth-session";
import { themeInitializationScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "EventSphere",
  description: "Find and book events and event services.",
  icons: { icon: { url: "/images/eventsphere-mark.png", type: "image/png", sizes: "128x128" } },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await getSession().catch(() => null);
  const account = session ? {
    firstName: session.user.name.trim().split(/\s+/u)[0] || "Account",
    image: session.user.image,
  } : null;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitializationScript }} />
      </head>
      <body id="site-top" className="flex min-h-dvh flex-col bg-cream text-forest antialiased">
        <a
          href="#main-content"
          className="sr-only rounded-lg bg-brand px-4 py-2 text-on-brand focus:not-sr-only focus:fixed focus:left-5 focus:top-3 focus:z-30"
        >
          Skip to content
        </a>
        <SiteFrame account={account} organizer={session?.user.role === "organizer"} footer={<Footer />}>
          {children}
        </SiteFrame>
      </body>
    </html>
  );
}
