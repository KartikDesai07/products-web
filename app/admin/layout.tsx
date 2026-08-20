import type { Metadata } from "next";
import type { ReactNode } from "react";

// Covers every /admin route including the login page (a Client Component
// that cannot export metadata itself).
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
