import { Link } from "@tanstack/react-router";

const YEAR = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="mx-auto flex w-full max-w-400 flex-col gap-2 px-4 py-4 md:flex-row md:items-baseline md:justify-between md:gap-6 md:px-8 lg:px-16 xl:px-25 xl:py-6 print:hidden">
      <p className="jt-muted text-sm">© {YEAR} Ruxera Digital</p>
      <p className="jt-muted text-sm">
        Documents are saved only in this browser. Back them up and keep records
        for 7 years.{" "}
        <Link className="jt-link" to="/privacy">
          Privacy
        </Link>
      </p>
    </footer>
  );
}
