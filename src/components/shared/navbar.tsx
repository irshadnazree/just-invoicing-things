import {
  AppHeader,
  AppHeaderBadge,
  ThemeToggle,
} from "@irshadnazree/just-things-ui";
import { Link, useLocation } from "@tanstack/react-router";

const links = [
  { to: "/", label: "Dashboard" },
  { to: "/quotation", label: "Quotations" },
  { to: "/invoice", label: "Invoices" },
] as const;

export default function Navbar() {
  const location = useLocation();
  const isActive = (to: string) => {
    if (to === "/") {
      return location.pathname === "/";
    }
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  return (
    <AppHeader
      actions={<ThemeToggle />}
      app="invoicing"
      badge={
        <AppHeaderBadge title="Quotations and invoices are stored only in this browser; clearing browser data deletes them">
          Saved locally · browser only
        </AppHeaderBadge>
      }
      className="app-header w-full print:hidden"
      homeRender={<Link to="/" />}
      nav={links.map(({ to, label }) => (
        <Link aria-current={isActive(to) ? "page" : undefined} key={to} to={to}>
          {label}
        </Link>
      ))}
    />
  );
}
