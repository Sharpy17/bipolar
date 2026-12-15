import Link from "next/link";
import { readDb } from "@/lib/sourcing/store";

export const dynamic = "force-dynamic";

export default function AdminHomePage() {
  const { items, suppliers } = readDb();
  const real = items.filter((i) => !i.isDemo);
  const pending = real.filter((i) => i.status === "pending").length;
  const accepted = real.filter((i) => i.status === "accepted").length;

  return (
    <main className="adm-home">
      <h1>Admin</h1>
      <div className="adm-cards">
        <Link href="/admin/sourcing" className="adm-card">
          <h2>Sourcing</h2>
          <p>Clipped finds from 1688 / Taobao, landed cost, QC, suppliers.</p>
          <span className="mono">
            {pending} pending · {accepted} accepted · {suppliers.length} suppliers
          </span>
        </Link>
        <Link href="/admin/finance" className="adm-card">
          <h2>Finance</h2>
          <p>Revenue, OPEX, CAPEX, payback and profitability.</p>
        </Link>
      </div>
    </main>
  );
}
