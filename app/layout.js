import "./globals.css";

export const metadata = {
  title: "Snacks Corner and More",
  description: "Tasty snacks, good vibes, always! Order on WhatsApp.",
  icons: {
    icon: "/snacks-corner-logo-2400.png",
    apple: "/snacks-corner-logo-2400.png",
    shortcut: "/snacks-corner-logo-2400.png",
  },
};

// Fonts are loaded via <link> below (not next/font/google, which broke
// the build with a loader error) — keep it that way.
export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fff9f5",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;700;800&family=Nunito:wght@400;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
