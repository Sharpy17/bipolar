import type { Metadata } from "next";
import { Unbounded, Onest } from "next/font/google";
import VariantSwitch from "@/components/VariantSwitch";
import "./lab.css";

const wide = Unbounded({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
  variable: "--l-wide",
  display: "swap",
});

const body = Onest({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500"],
  variable: "--l-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KOLOKO: лукбук дропа 01",
};

export default function LabLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`l-root ${wide.variable} ${body.variable}`}>
      {children}
      <VariantSwitch />
    </div>
  );
}
