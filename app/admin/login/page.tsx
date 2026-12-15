import { redirect } from "next/navigation";
import { adminConfigured, isAdmin } from "@/lib/admin/auth";
import LoginForm from "./LoginForm";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  if (await isAdmin()) redirect(next?.startsWith("/admin") ? next : "/admin");

  return (
    <main className="adm-login">
      {adminConfigured() ? (
        <LoginForm next={next ?? "/admin"} />
      ) : (
        <form>
          <h1>KOLOKO admin</h1>
          <p className="adm-hint">
            Set <code>ADMIN_PASSWORD</code> in <code>.env</code> and restart <code>npm run dev</code>.
          </p>
        </form>
      )}
    </main>
  );
}
