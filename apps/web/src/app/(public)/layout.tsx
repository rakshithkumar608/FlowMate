import { PublicFooter } from "@/components/brand/public-footer";
import { PublicNavbar } from "@/components/brand/public-navbar";
import { ReactNode } from "react";

export default function PublicLayout({children}: {children: ReactNode}) {
  return (
    <div className="flex min-h-screen flex-col bg-fm-bg">
      <PublicNavbar />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  )
}
