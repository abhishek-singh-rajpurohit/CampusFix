import type { Metadata } from "next";
import { Inter, Noto_Sans_Devanagari, Plus_Jakarta_Sans } from "next/font/google";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Navbar } from "@/components/layout/Navbar";
import { NetworkStatusBanner } from "@/components/ui/NetworkStatusBanner";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { AccessibilityProvider } from "@/features/accessibility/AccessibilityProvider";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { I18nProvider } from "@/features/i18n/I18nProvider";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  variable: "--font-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "CampusFix — Report. Track. Resolve.",
    template: "%s | CampusFix",
  },
  description:
    "Smart Campus Infrastructure & Issue Resolution Platform. Report campus issues, track maintenance progress, and verify resolutions transparently.",
};

const PREHYDRATION_A11Y_SCRIPT = `
(function(){
  try {
    var a = JSON.parse(localStorage.getItem('campusfix_a11y') || '{}');
    var root = document.documentElement;
    if (a.theme === 'dark' || a.theme === 'high-contrast' || a.theme === 'light') {
      root.setAttribute('data-theme', a.theme);
      if (a.theme === 'dark' || a.theme === 'high-contrast') root.classList.add('dark');
    }
    if (a.fontScale === 'sm' || a.fontScale === 'base' || a.fontScale === 'lg') {
      root.setAttribute('data-font-scale', a.fontScale);
    }
    if (typeof a.lowDataMode === 'boolean') {
      root.setAttribute('data-low-data', String(a.lowDataMode));
    }
    var loc = localStorage.getItem('campusfix_locale');
    if (loc === 'en' || loc === 'hi') root.lang = loc;
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      data-font-scale="base"
      data-low-data="false"
      suppressHydrationWarning
      className={`${inter.variable} ${jakarta.variable} ${devanagari.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREHYDRATION_A11Y_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <AccessibilityProvider>
          <I18nProvider>
            <AuthProvider>
              <ToastProvider>
                <a href="#main-content" className="skip-link">
                  Skip to main content
                </a>
                <Navbar />
                <NetworkStatusBanner />
                <main id="main-content" className="flex-1">
                  {children}
                </main>
                <Footer />
                <MobileBottomNav />
              </ToastProvider>
            </AuthProvider>
          </I18nProvider>
        </AccessibilityProvider>
      </body>
    </html>
  );
}
