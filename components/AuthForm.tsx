"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/Icons";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const body = isLogin
      ? { email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") }
      : {
          name: String(form.get("name") ?? ""),
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
        };
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        setBusy(false);
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-[380px]">
      <div className="mb-8">
        <p className="section-title mb-2">Orbit workspace</p>
        <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-ink">
          {isLogin ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-2 text-[13px] text-muted">
          {isLogin
            ? "Sign in to pick up where your team left off."
            : "Start tracking work with a clear, focused view."}
        </p>
      </div>

      <form onSubmit={submit} className="space-y-4">
        {!isLogin && (
          <div>
            <label className="label-text" htmlFor="name">
              Full name
            </label>
            <input id="name" name="name" className="input" placeholder="Avery Chen" autoComplete="name" required minLength={2} />
          </div>
        )}
        <div>
          <label className="label-text" htmlFor="email">
            Work email
          </label>
          <input id="email" name="email" type="email" className="input" placeholder="you@company.com" autoComplete="email" required />
        </div>
        <div>
          <label className="label-text" htmlFor="password">
            Password
          </label>
          <input id="password" name="password" type="password" className="input" placeholder={isLogin ? "Your password" : "At least 8 characters"} autoComplete={isLogin ? "current-password" : "new-password"} required minLength={isLogin ? 1 : 8} />
        </div>

        {error && (
          <p role="alert" className="rounded-md border border-[#f0c5b8] bg-accent-soft px-3 py-2 text-[12px] font-medium text-[#9c3b1a]">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="btn btn-primary h-10 w-full">
          {busy ? "Please wait…" : isLogin ? "Sign in" : "Create account"}
          {!busy && <Icon name="chevronRight" className="h-4 w-4" />}
        </button>
      </form>

      <p className="mt-6 text-center text-[13px] text-muted">
        {isLogin ? "New to Orbit?" : "Already have an account?"}{" "}
        <Link href={isLogin ? "/register" : "/login"} className="font-semibold text-accent hover:underline">
          {isLogin ? "Create an account" : "Sign in"}
        </Link>
      </p>

      {isLogin && (
        <div className="mt-8 rounded-lg border border-line bg-surface px-4 py-3">
          <p className="section-title mb-1">Demo account</p>
          <p className="font-key text-[12px] text-ink">avery@orbit.dev / password123</p>
        </div>
      )}
    </div>
  );
}
