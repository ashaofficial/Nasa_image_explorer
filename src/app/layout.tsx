// app/layout.tsx or app/layout.js
import "./globals.css";
import { ReactNode } from "react";

export const metadata = {
  title: "NASA Image Explorer",
  description: "Explore NASA images using their API",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
