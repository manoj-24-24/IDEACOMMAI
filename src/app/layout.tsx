import type { Metadata, Viewport } from "next";

import { ServiceWorkerRegistrar } from "@/components/pwa/ServiceWorkerRegistrar";

import "./globals.css";

export const metadata: Metadata = {
  applicationName: "IdeaComm AI",
  title: "IdeaComm AI — Speak Your Thoughts. Communicate Your Ideas.",
  description:
    "Speak freely and turn your thoughts into clear communication. IdeaComm AI organises your key points and writes the message for your chosen purpose, audience, tone and format.",
  // iOS ignores the manifest for the home-screen title and icon.
  appleWebApp: {
    capable: true,
    title: "IdeaComm",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  // Next emits the modern `mobile-web-app-capable`; older iOS Safari still
  // needs the apple-prefixed name to launch the home-screen app standalone.
  other: { "apple-mobile-web-app-capable": "yes" },
  icons: {
    // Listed explicitly: setting the apple icon opts out of the automatic
    // file-convention favicon link, which would otherwise leave the tab blank.
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6f7fb",
};

/**
 * Chrome can dispatch `beforeinstallprompt` before React hydrates, which would
 * lose the event and hide the install button. Capture it as early as possible
 * and let the component pick it up on mount.
 */
const INSTALL_PROMPT_CAPTURE = `
window.addEventListener('beforeinstallprompt', function (event) {
  event.preventDefault();
  window.__installPromptEvent = event;
  window.dispatchEvent(new Event('installpromptready'));
});
`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <script dangerouslySetInnerHTML={{ __html: INSTALL_PROMPT_CAPTURE }} />
        {children}
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
