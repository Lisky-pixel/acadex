import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/app/(auth)/auth-card";
import { RegisterForm } from "@/app/(auth)/forms";
import { getCurrentSession } from "@/lib/auth/guards";
import { HOME_PATH } from "@/lib/auth/routes";

export const metadata: Metadata = { title: "Organise a conference" };

/**
 * Signup for conference organisers. Authors and reviewers do not sign up
 * here: they join a conference through the private link its organisers share.
 */
export default async function RegisterPage() {
  const session = await getCurrentSession();
  if (session) redirect(HOME_PATH[session.user.role]);

  return (
    <AuthCard
      title="Organise a conference"
      description="Create your organiser account. You can then request your conference, and once it is approved, share its private signup link with your authors."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="text-mark font-medium underline-offset-4 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
