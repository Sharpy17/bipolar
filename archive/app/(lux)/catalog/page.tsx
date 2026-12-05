import { Suspense } from "react";
import type { Metadata } from "next";
import CatalogView from "@/components/CatalogView";

export const metadata: Metadata = { title: "Каталог · KOLOKO" };

export default function CatalogPage() {
  return (
    <div className="page wrap">
      <div className="page__head">
        <h1>
          Всё, что есть
          <br />
          <span className="muted">сейчас в Бишкеке.</span>
        </h1>
      </div>
      <Suspense>
        <CatalogView />
      </Suspense>
    </div>
  );
}
