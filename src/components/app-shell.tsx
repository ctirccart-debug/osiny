"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Cpu,
  LogOut,
  Menu,
  Search,
  Settings,
  Shield,
  Users,
  LayoutDashboard,
  FileText,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

type Item = {
  href: string;
  label: string;
  icon: React.ElementType;
};

export function AppShell({
  children,
  isAdmin,
}: {
  children: React.ReactNode;
  isAdmin: boolean;
}) {
  const pathname = usePathname();

  const [open, setOpen] = useState(true);

  const items: Item[] = [
    {
      href: "/dashboard",
      label: "Dashboard",
      icon: LayoutDashboard,
    },
    {
      href: "/search",
      label: "Search",
      icon: Search,
    },
    {
      href: "/account",
      label: "Account",
      icon: Shield,
    },
  ];

  if (isAdmin) {
    items.push(
      {
        href: "/admin",
        label: "Admin",
        icon: Cpu,
      },
      {
        href: "/admin/users",
        label: "Users",
        icon: Users,
      },
      {
        href: "/admin/logs",
        label: "Logs",
        icon: FileText,
      },
      {
        href: "/admin/settings",
        label: "Settings",
        icon: Settings,
      },
      {
        href: "/admin/mappings",
        label: "Mappings",
        icon: Cpu,
      },
    );
  }

  return (
    <div className="min-h-screen bg-black text-green-300">
      {/* TOPBAR */}
      <div
        className="
          fixed
          left-0
          right-0
          top-0
          z-50
          flex
          items-center
          justify-between
          border-b
          border-green-500/10
          bg-black/60
          px-4
          py-3
          backdrop-blur-xl
        "
      >
        <button
          onClick={() => setOpen(true)}
          className="
            rounded-lg
            border
            border-green-500/20
            bg-green-500/10
            p-2
            transition-all
            hover:bg-green-500/20
          "
        >
          <Menu className="h-5 w-5 text-green-400" />
        </button>

        <div className="text-center">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-green-500/70">
            Ops Panel
          </p>

          <p className="font-mono text-sm text-green-400">
            Smart Lookup
          </p>
        </div>

        <div
          className="
            flex
            items-center
            gap-1
            rounded-full
            border
            border-green-500/20
            bg-green-500/10
            px-3
            py-1
            text-[11px]
            uppercase
          "
        >
          <Activity className="h-3 w-3 text-green-400" />
          Live
        </div>
      </div>

      {/* OVERLAY */}
      {open && (
        <div
          onClick={() => setOpen(false)}
          className="
            fixed
            inset-0
            z-40
            bg-black/80
            backdrop-blur-sm
            md:hidden
          "
        />
      )}

      {/* SIDEBAR */}
      <div
        className={`
          fixed
          left-0
          top-0
          z-50
          h-full
          w-[290px]
          border-r
          border-green-500/10
          bg-black/95
          backdrop-blur-2xl
          transition-transform
          duration-300
          ${
            open
              ? "translate-x-0"
              : "-translate-x-full"
          }
        `}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-green-500/10 p-5">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.35em] text-green-500/60">
              Intelligence
            </p>

            <h2 className="mt-2 font-mono text-2xl font-black uppercase text-green-400">
              OPS PANEL
            </h2>
          </div>

          <button
            onClick={() => setOpen(false)}
            className="
              rounded-lg
              border
              border-green-500/20
              p-2
              hover:bg-green-500/10
            "
          >
            <X className="h-4 w-4 text-green-400" />
          </button>
        </div>

        {/* STATUS */}
        <div className="border-b border-green-500/10 p-4">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.2em] text-green-500/70">
            <Cpu className="h-4 w-4" />
            Node Online
          </div>
        </div>

        {/* NAV */}
        <div className="space-y-2 p-4">
          {items.map((item) => {
            const Icon = item.icon;

            const active =
              pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`
                  flex
                  items-center
                  gap-3
                  rounded-xl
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
                      ? `
                        border-green-500/30
                        bg-green-500/15
                        text-green-300
                        shadow-[0_0_20px_rgba(34,197,94,0.2)]
                      `
                      : `
                        border-transparent
                        text-green-500/70
                        hover:border-green-500/20
                        hover:bg-green-500/5
                      `
                  }
                `}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </div>

        {/* FOOTER */}
        <div className="absolute bottom-0 left-0 right-0 border-t border-green-500/10 p-4">
          <LogoutButton />
        </div>
      </div>

      {/* PAGE */}
      <main
        className={`
          pt-[80px]
          transition-all
          duration-300
          ${open ? "md:ml-[290px]" : "md:ml-0"}
        `}
      >
        {children}
      </main>
    </div>
  );
}

function LogoutButton() {
  const router = useRouter();

  async function logout() {
    const response = await fetch(
      "/api/auth/logout",
      {
        method: "POST",
      },
    );

    if (!response.ok) {
      toast.error("Logout failed");
      return;
    }

    toast.success("Logged out");

    router.push("/signin");

    router.refresh();
  }

  return (
    <button
      onClick={logout}
      className="
        flex
        w-full
        items-center
        justify-center
        gap-2
        rounded-xl
        border
        border-green-500/20
        bg-green-500/10
        px-4
        py-3
        font-mono
        text-sm
        uppercase
        tracking-[0.12em]
        text-green-300
        transition-all
        hover:bg-green-500/20
      "
    >
      <LogOut className="h-4 w-4" />
      Logout
    </button>
  );
}