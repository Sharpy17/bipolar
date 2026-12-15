"use client";

import { useActionState } from "react";
import { login } from "../actions";

export default function LoginForm({ next }: { next: string }) {
  const [error, action, pending] = useActionState(login, null);
  return (
    <form action={action}>
      <h1>KOLOKO admin</h1>
      <input type="hidden" name="next" value={next} />
      <input
        type="password"
        name="password"
        placeholder="Password"
        autoComplete="current-password"
        autoFocus
        required
      />
      {error && <p className="adm-error">{error}</p>}
      <button type="submit" disabled={pending}>
        {pending ? "…" : "Log in"}
      </button>
    </form>
  );
}
