import { ClerkProvider } from "@clerk/nextjs";
import { Geist, Geist_Mono } from "next/font/google";
import CommandPalette from "../components/CommandPalette";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Draftboard — Documents & Infinite Canvas in Real Time",
  description:
    "Write structured word documents, map ideas on an infinite canvas, and collaborate live with your team in one unified workspace.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: ["/icon.svg"],
    apple: ["/logo.svg"],
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-background text-foreground selection:bg-accent-soft selection:text-accent"
      >
        <ClerkProvider
          signInUrl="/sign-in"
          signUpUrl="/sign-up"
          appearance={{
            variables: {
              colorPrimary: "#2f55ff",
              colorText: "#141413",
              colorBackground: "#ffffff",
              colorInputBackground: "#faf9f6",
              colorInputText: "#141413",
              borderRadius: "0.75rem",
            },
          }}
        >
          {children}
          <CommandPalette />
        </ClerkProvider>
      </body>
    </html>
  );
}
