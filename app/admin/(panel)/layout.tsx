import Link from "next/link";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin/auth";
import AdminNav from "@/components/admin/AdminNav";
import { logout } from "../actions";

// Everything under (panel) requires the admin login.
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");

  return (
    <>
      <header className="adm-bar">
        <Link href="/admin" className="adm-brand">
          KOLOKO<span>admin</span>
        </Link>
        <AdminNav />
        <div className="adm-bar-side">
          <Link href="/" target="_blank">
            Store ↗
          </Link>
          <form action={logout}>
            <button type="submit">Log out</button>
          </form>
        </div>
      </header>
      {children}
    </>
  );
}
