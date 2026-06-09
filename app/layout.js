import { Inter } from "next/font/google";
import "./globals.css";
import { SpeedInsights } from '@vercel/speed-insights/next';

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata = {
  title: "Harare Dashboard",
  description: "Live Pro Clubs stats, banter and bragging rights for Harare.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${inter.variable} dark`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col antialiased">
        {children}
        <SpeedInsights />
      </body>
    </html>
  );
}
