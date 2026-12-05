"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Preview-only tool for comparing design directions. Remove before launch.
const VARIANTS = [
  { href: "/", label: "Люкс" },
  { href: "/v/lab", label: "Креатив" },
  { href: "/v/pill", label: "Пилюля" },
  { href: "/v/color", label: "Цвет" },
];

export default function VariantSwitch() {
  const path = usePathname();
  return (
    <nav className="vswitch" aria-label="Варианты дизайна">
      {VARIANTS.map((v) => {
        const on = v.href === "/" ? !path.startsWith("/v/") : path.startsWith(v.href);
        return (
          <Link key={v.href} href={v.href} className={on ? "is-on" : undefined} aria-current={on ? "page" : undefined}>
            {v.label}
          </Link>
        );
      })}
    </nav>
  );
}
