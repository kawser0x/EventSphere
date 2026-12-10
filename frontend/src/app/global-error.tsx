"use client";

import { Brand } from "@/components/layout/brand";
import { ServerErrorPage } from "@/components/layout/server-error-page";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { themeInitializationScript } from "@/lib/theme";
import "./globals.css";

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Something went wrong | EventSphere</title>
        <script dangerouslySetInnerHTML={{ __html: themeInitializationScript }} />
      </head>
      <body className="min-h-dvh bg-cream text-forest antialiased">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
            <Brand />
            <ThemeToggle />
          </div>
        </header>
        <main>
          <ServerErrorPage retry={retry} />
        </main>
      </body>
    </html>
  );
}
