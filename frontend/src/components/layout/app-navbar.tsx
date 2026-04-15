import { SearchIcon } from "lucide-react";
import { useId, useMemo } from "react";
import { Link } from "@tanstack/react-router";

import Logo from "@/components/navbar-components/logo";
import NotificationMenu from "@/components/navbar-components/notification-menu";
import UserMenu from "@/components/navbar-components/user-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useAuth } from "@/features/auth/hooks/use-auth";

// Navigation links array to be used in both desktop and mobile menus
const navigationLinks = [
  { href: "/dashboard", label: "Tableau de bord", requiresRole: false },
  { href: "/admin", label: "Administration", requiresRole: ["super_admin", "administrator"] },
  { href: "/gestion-dossiers", label: "Gestion des dossiers", requiresRole: true },
  { href: "/gestion-remboursements", label: "Remboursements", requiresRole: true },
  { href: "/resiliation", label: "Demande de résiliation", requiresRole: true },
  { href: "/rapports", label: "Rapport", requiresRole: true },
] as const;


export default function AppNavbar() {
  const id = useId();
  const { role, hasAnyRole } = useAuth();

  const visibleLinks = useMemo(() => {
    return navigationLinks.filter((link) => {
      // Public link (no role required)
      if (link.requiresRole === false) return true;

      // If user has no role, hide role-protected links
      if (!role) return false;

      // Explicit role list required (e.g., Administration)
      if (Array.isArray(link.requiresRole)) {
        return hasAnyRole(link.requiresRole);
      }

      // Generic role-protected link: any authenticated role is ok
      return !!role;
    });
  }, [role, hasAnyRole]);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 md:px-6">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Left side */}
          <div className="flex flex-1 items-center gap-2">
            {/* Mobile menu trigger */}
            <Popover>
              <PopoverTrigger
                render={(props) => (
                  <Button
                    {...props}
                    className="group size-8 md:hidden"
                    size="icon"
                    variant="ghost"
                  >
                    <svg
                      className="pointer-events-none"
                      fill="none"
                      height={16}
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      width={16}
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        className="-translate-y-[7px] origin-center transition-all duration-300 ease-[cubic-bezier(.5,.85,.25,1.1)] group-aria-expanded:translate-x-0 group-aria-expanded:translate-y-0 group-aria-expanded:rotate-315"
                        d="M4 12L20 12"
                      />
                      <path
                        className="origin-center transition-all duration-300 ease-[cubic-bezier(.5,.85,.25,1.8)] group-aria-expanded:rotate-45"
                        d="M4 12H20"
                      />
                      <path
                        className="origin-center translate-y-[7px] transition-all duration-300 ease-[cubic-bezier(.5,.85,.25,1.1)] group-aria-expanded:translate-y-0 group-aria-expanded:rotate-135"
                        d="M4 12H20"
                      />
                    </svg>
                  </Button>
                )}
              />
              <PopoverContent align="start" className="w-48 p-1 md:hidden">
                <NavigationMenu className="max-w-none *:w-full">
                  <NavigationMenuList className="flex-col items-start gap-0">
                    {visibleLinks.map((link) => (
                      <NavigationMenuItem className="w-full" key={link.label}>
                        <Link
                          activeProps={{ className: "bg-accent/50 text-primary font-medium" }}
                          className={cn(
                            "group flex flex-col gap-1 rounded-md px-3 py-2 text-xs outline-none transition-all hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus-visible:outline-1 focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg:not([class*='size-'])]:size-3.5 [&_svg:not([class*='text-'])]:text-muted-foreground",
                          )}
                          to={link.href}
                        >
                          <span className="relative">
                            {link.label}
                            <span className="absolute -left-3 top-1/2 h-4 w-1 -translate-y-1/2 rounded-full bg-primary opacity-0 transition-all group-hover:opacity-100 group-[.active]:opacity-100" />
                          </span>
                        </Link>
                      </NavigationMenuItem>
                    ))}
                  </NavigationMenuList>
                </NavigationMenu>
              </PopoverContent>
            </Popover>
            {/* Logo */}
            <div className="flex items-center">
              <Link className="text-primary hover:text-primary/90 flex items-center" to="/">
                <Logo />
              </Link>
            </div>
          </div>
          {/* Middle area */}
          <div className="grow">
            {/* Search form */}
            <div className="relative mx-auto w-full max-w-xs">
              <Input
                className="peer h-8 ps-8 pe-10"
                id={id}
                placeholder="Search..."
                type="search"
              />
              <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center justify-center ps-2 text-muted-foreground/80 peer-disabled:opacity-50">
                <SearchIcon size={16} />
              </div>
              <div className="pointer-events-none absolute inset-y-0 end-0 flex items-center justify-center pe-2 text-muted-foreground">
                <kbd className="inline-flex h-5 max-h-full items-center rounded border px-1 font-[inherit] font-medium text-[0.625rem] text-muted-foreground/70">
                  ⌘K
                </kbd>
              </div>
            </div>
          </div>
          {/* Right side */}
          <div className="flex flex-1 items-center justify-end gap-2">
            {/* Notification */}
            <NotificationMenu />
            {/* User menu */}
            <UserMenu />
          </div>
        </div>
        {/* Bottom navigation */}
        <div className="border-t py-2 max-md:hidden">
          <NavigationMenu>
            <NavigationMenuList className="gap-4">
              {visibleLinks.map((link) => (
                <NavigationMenuItem key={link.label}>
                  <Link
                    activeProps={{ className: "text-primary after:scale-x-100" }}
                    className="relative py-1 text-sm text-muted-foreground transition-colors hover:text-primary after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:origin-bottom-right after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 after:ease-in-out hover:after:origin-bottom-left hover:after:scale-x-100"
                    to={link.href}
                  >
                    {link.label}
                  </Link>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </div>
      </div>
    </header>
  );
}
