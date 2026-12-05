import Image from "next/image";
import Link from "next/link";
import {
  Bell,
  Car,
  CreditCard,
  Handshake,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  CalendarDays,
  Plus,
  PlusCircle,
  Receipt,
  Search,
  Settings,
  Truck,
  User,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { signOutAction } from "@/components/shared/login-actions";


// DESIGN.md Section 8 admin shell (built once here; the (admin) layout will
// adopt it when the authenticated admin routes land). Left graphite sidebar
// with grouped nav, top bar with page title, search and "Add vehicle", and
// the content <main>. Sidebar stacks above content on mobile (no drawer JS).

type AdminShellProps = {
  children: React.ReactNode;
  current?: string;
  /** Top-bar page title; defaults to the shell-wide label. */
  topBarTitle?: string;
  /** Top-bar primary action; defaults to "Add vehicle". */
  action?: React.ReactNode;
};

// Neutral signed-in identity placeholder until staff profiles land in the DB.
const userInitials = "KH";
const userName = "Staff member";
const userRole = "KHANS TRADING Ltd";

const navGroups = [
  {
    label: "Sales",
    items: [
      { href: "/staff/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/staff/deals", label: "Deals", icon: Handshake },
      { href: "/staff/enquiries", label: "Enquiries", icon: Mail },
      { href: "/staff/viewings", label: "Viewings", icon: CalendarDays },
      { href: "/staff/customers", label: "Customers", icon: Users },
    ],
  },
  {
    label: "Stock",
    items: [
      { href: "/staff/inventory", label: "Inventory", icon: Car },
      { href: "/staff/add-vehicle", label: "Add Vehicle", icon: PlusCircle },
      { href: "/staff/shipments", label: "Shipments", icon: Truck },
      { href: "/staff/costing", label: "Costing", icon: Receipt },
    ],
  },
  {
    label: "Finance",
    items: [{ href: "/staff/payments", label: "Payments", icon: CreditCard }],
  },
  {
    label: "System",
    items: [{ href: "/staff/settings", label: "Settings", icon: Settings }],
  },
] as const;

function AdminSidebarNav({ current }: { current?: string }) {
  return (
    <>
      <nav aria-label="Admin" className="flex flex-1 flex-col gap-6">
        {navGroups.map((group) => (
          <div key={group.label} className="flex flex-col gap-1">
            <p className="px-3 pb-1 font-body text-eyebrow uppercase text-mist">
              {group.label}
            </p>
            {group.items.map((item) => {
              const active = current === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-sm px-3 font-body text-small transition-colors",
                    active
                      ? "bg-white/10 text-white"
                      : "text-mist hover:bg-white/5 hover:text-white",
                  )}
                >
                  <item.icon aria-hidden="true" className="size-5" strokeWidth={1.5} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="flex items-center gap-3 border-t border-white/10 pt-4">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-champagne font-body text-caption font-semibold text-ink"
        >
          {userInitials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-body text-small font-medium text-white">
            {userName}
          </p>
          <p className="truncate font-body text-caption text-mist">
            {userRole}
          </p>
        </div>
        <form action={signOutAction}>
          <button
            type="submit"
            aria-label="Log out"
            className="flex size-11 items-center justify-center rounded-sm text-mist transition-colors hover:text-white"
          >
            <LogOut aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </button>
        </form>
      </div>
    </>
  );
}

export function AdminShell({ children, current, topBarTitle, action }: AdminShellProps) {
  return (
    <div className="admin-scroll flex min-h-screen flex-col bg-ivory lg:flex-row">
      {/* Desktop sidebar */}
      <aside className="admin-scroll-dark hidden flex-col gap-8 bg-graphite px-4 py-6 text-white lg:flex lg:w-64 lg:shrink-0">
        <div>
          <Image
            src="/brand/logo-white.png"
            alt="KHANS TRADING Ltd."
            width={1600}
            height={537}
            className="h-10 w-auto object-contain"
          />
          <p className="pt-2 font-body text-eyebrow uppercase text-mist">
            Dealership Ops
          </p>
        </div>
        <AdminSidebarNav current={current} />
      </aside>

      {/* Mobile collapsible sidebar bar */}
      <details className="group border-b border-ink bg-graphite text-white lg:hidden">
        <summary className="flex h-16 cursor-pointer list-none items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Image
              src="/brand/logo-white.png"
              alt="KHANS TRADING Ltd."
              width={1600}
              height={537}
              className="h-10 w-auto object-contain"
            />
            <span className="hidden font-body text-eyebrow uppercase text-mist sm:inline">
              Dealership Ops
            </span>
          </div>
          <span className="flex size-11 items-center justify-center rounded-full bg-ink text-white transition-colors group-hover:bg-champagne group-hover:text-ink">
            <Menu aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </span>
        </summary>
        <div className="admin-scroll-dark flex flex-col gap-6 border-t border-white/10 px-4 py-6 sm:px-6">
          <AdminSidebarNav current={current} />
        </div>
      </details>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b border-graphite bg-ink px-4 text-white sm:px-6 lg:h-20 lg:px-8">
          <p className="truncate font-heading text-h3 text-white lg:text-h3-lg">
            {topBarTitle ?? "Dealership Operations"}
          </p>
          <div className="relative hidden flex-1 items-center md:flex">
            <label htmlFor="admin-search" className="sr-only">
              Search
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 size-5 text-mist"
              strokeWidth={1.5}
            />
            <input
              id="admin-search"
              type="search"
              className="h-11 w-full max-w-md rounded-sm border border-graphite bg-graphite pl-10 pr-14 font-body text-small text-white placeholder:text-mist focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne"
            />
            <span
              aria-hidden="true"
              className="absolute right-3 rounded-sm border border-stone/20 bg-ink px-1.5 font-body text-caption text-mist"
            >
              ⌘K
            </span>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-3">
            <button
              type="button"
              aria-label="Notifications"
              className="flex size-11 items-center justify-center rounded-full bg-graphite text-white transition-colors hover:bg-champagne hover:text-ink"
            >
              <Bell aria-hidden="true" className="size-5" strokeWidth={1.5} />
            </button>
            {action ?? (
              <Link
                href="/staff/add-vehicle"
                className={buttonVariants({ variant: "accent" })}
              >
                <Plus aria-hidden="true" className="mr-2 size-5" strokeWidth={1.5} />
                Add vehicle
              </Link>
            )}
            <form action={signOutAction}>
              <button
                type="submit"
                aria-label="Logout"
                className="inline-flex min-h-11 items-center gap-2 rounded-sm border border-white/30 px-3 font-body text-small font-medium text-white transition-colors hover:bg-white hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne"
              >
                <LogOut aria-hidden="true" className="size-5" strokeWidth={1.5} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </form>
            <button
              type="button"
              aria-label="Account"
              className="flex size-11 items-center justify-center rounded-full bg-graphite text-white transition-colors hover:bg-champagne hover:text-ink"
            >
              <User aria-hidden="true" className="size-5" strokeWidth={1.5} />
            </button>
          </div>
        </header>

        <main id="main-content" className="flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
