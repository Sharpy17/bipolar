import type { Metadata, Viewport } from "next";
import { Dela_Gothic_One, Golos_Text } from "next/font/google";
import { CartProvider } from "@/lib/cart";
import "./globals.css";
import "./color.css";

const display = Dela_Gothic_One({
  subsets: ["latin", "cyrillic"],
  weight: "400",
  variable: "--c-display",
  display: "swap",
});

const body = Golos_Text({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
  variable: "--c-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "KOLOKO: оверсайз и darkwear в Бишкеке",
  description:
    "Оверсайз и darkwear в эстетике Шанхая, Сеула и Токио. Каждую вещь проверяем руками. Доставка по Бишкеку и Кыргызстану.",
};

export const viewport: Viewport = {
  themeColor: "#121212",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className={`c-root ${display.variable} ${body.variable}`}>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
