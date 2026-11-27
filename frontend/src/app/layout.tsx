import type { Metadata } from "next";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { getSession } from "@/lib/auth-session";
import "./globals.css";

export const metadata: Metadata = {
  title: "EventSphere",
  description: "Find and book events and event services.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await getSession().catch(() => null);

  return (
    <html lang="en">
      <body id="site-top" className="flex min-h-dvh flex-col bg-cream text-forest antialiased">
        <a
          href="#main-content"
          className="sr-only rounded-lg bg-forest px-4 py-2 text-cream focus:not-sr-only focus:fixed focus:left-5 focus:top-3 focus:z-30"
        >
          Skip to content
        </a>
        <Navbar signedIn={Boolean(session)} />
        <main id="main-content" tabIndex={-1} className="flex-1 scroll-mt-24">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
