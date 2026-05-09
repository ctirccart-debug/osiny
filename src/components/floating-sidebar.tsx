"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Menu,
  Search,
  LayoutDashboard,
  Users,
  Settings,
  Shield,
  LogOut,
} from "lucide-react";

const links = [
  {
    label: "Search",
    href: "/search",
    icon: Search,
  },
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Users",
    href: "/admin/users",
    icon: Users,
  },
  {
    label: "Settings",
    href: "/admin/settings",
    icon: Settings,
  },
  {
    label: "Account",
    href: "/account",
    icon: Shield,
  },
];

export function FloatingSidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* TOP BAR */}
      <div className="fixed left-0 right-0 top-0 z-50 flex items-center justify-between border-b border-primary/15 bg-black/60 px-4 py-3 backdrop-blur-xl">
        <button
          onClick={() => setOpen(true)}
          className="rounded-xl border border-primary/20 bg-primary/10 p-2 text-primary"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-primary/70">
            OPS PANEL
          </p>

          <p className="font-mono text-sm text-primary">
            Cyber Intelligence Console
          </p>
        </div>

        <div className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 font-mono text-xs text-primary">
          LIVE
        </div>
      </div>

      {/* OVERLAY */}
      {open ? (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm"
        />
      ) : null}

      {/* SIDEBAR */}
      <div
        className={`
          fixed
          left-0
          top-0
          z-50
          h-full
          w-[280px]
          border-r
          border-primary/15
          bg-black/90
          backdrop-blur-2xl
          transition-transform
          duration-300
          ${open ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        <div className="border-b border-primary/10 p-5">
          <p className="font-mono text-xs uppercase tracking-[0.35em] text-primary/60">
            Search Intel
          </p>

          <h2 className="mt-3 font-mono text-2xl font-black uppercase text-primary">
            OPS PANEL
          </h2>

          <p className="mt-2 text-xs text-muted-foreground">
            Node online
          </p>
        </div>

        <div className="space-y-2 p-4">
          {links.map((link) => {
            const Icon = link.icon;

            const active = pathname.startsWith(link.href);

            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`
                  flex
                  items-center
                  gap-3
                  rounded-2xl
                  border
                  px-4
                  py-3
                  font-mono
                  text-sm
                  uppercase
                  tracking-[0.12em]
                  transition-all
                  ${
                    active
                      ? "border-primary/40 bg-primary/15 text-primary shadow-[0_0_25px_rgba(34,197,94,0.2)]"
                      : "border-transparent text-primary/70 hover:border-primary/20 hover:bg-primary/5"
                  }
                `}
              >
                <Icon className="h-4 w-4" />
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="absolute bottom-5 left-4 right-4">
          <button className="flex w-full items-center justify-center gap-2 rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3 font-mono text-sm uppercase tracking-[0.12em] text-primary/80 hover:bg-primary/10">
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </div>
    </>
  );
}
