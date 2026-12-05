import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import VariantSwitch from "@/components/VariantSwitch";
import "./pill.css";

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "800"],
  variable: "--pl-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KOLOKO: darkwear и оверсайз в Бишкеке",
};

export default function PillLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`pl-root ${manrope.variable}`}>
      {children}
      <VariantSwitch />
    </div>
  );
}
