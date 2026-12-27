import "./globals.css";

export const metadata = {
  title: "Snacks Corner and More",
  description: "Snacks Corner and More — tasty snacks, good vibes, always! Order on WhatsApp.",
  icons: {
    icon: "/snacks-corner-logo-2400.png",
    apple: "/snacks-corner-logo-2400.png",
    shortcut: "/snacks-corner-logo-2400.png",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0e0c09",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;800&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('scam_theme');document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light');}catch(e){document.documentElement.setAttribute('data-theme','light');}})();` }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
