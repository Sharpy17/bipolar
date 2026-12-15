"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Sections of the admin panel. Add new ones here.
const SECTIONS = [
  { href: "/admin/sourcing", label: "Sourcing" },
  { href: "/admin/finance", label: "Finance" },
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className="adm-nav">
      {SECTIONS.map((s) => (
        <Link
          key={s.href}
          href={s.href}
          aria-current={path === s.href || path.startsWith(`${s.href}/`) ? "page" : undefined}
        >
          {s.label}
        </Link>
      ))}
    </nav>
  );
}
