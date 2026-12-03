import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLogin({ params }: PageProps<"/[locale]/admin/login">) {
  const { locale } = await params;
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-16">
      <h1 className="text-2xl font-semibold tracking-tight">Admin sign-in</h1>
      <div className="mt-6"><LoginForm locale={locale} /></div>
    </main>
  );
}
