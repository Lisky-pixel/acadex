import { CalendarClock, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { joinConferenceAction } from "@/app/(auth)/actions";
import { AuthCard } from "@/app/(auth)/auth-card";
import { RegisterForm } from "@/app/(auth)/forms";
import { Button } from "@/components/ui/button";
import { getCurrentSession } from "@/lib/auth/guards";
import { HOME_PATH } from "@/lib/auth/routes";
import { formatDate } from "@/lib/format";
import { findConferenceByToken, isParticipant } from "@/lib/participants";

export const metadata: Metadata = { title: "Join a conference" };

/**
 * A conference's private signup link. New people create an account here and
 * join the conference in one step; people who already have an account sign
 * in and join with a click.
 */
export default async function JoinPage({ params }: PageProps<"/join/[token]">) {
  const { token } = await params;
  const [conference, session] = await Promise.all([
    findConferenceByToken(token),
    getCurrentSession(),
  ]);

  if (!conference) {
    return (
      <AuthCard
        title="This link is not valid"
        description="It may have been mistyped, or the organisers may have replaced it with a new one. Ask them for the current link."
      />
    );
  }

  const facts = (
    <div className="text-muted-foreground space-y-1.5 text-sm">
      <p className="flex items-center gap-2">
        <CalendarClock aria-hidden className="size-4 shrink-0" />
        Papers close {formatDate(conference.closesAt)}
      </p>
      {conference.venue && (
        <p className="flex items-center gap-2">
          <MapPin aria-hidden className="size-4 shrink-0" />
          {conference.venue}
        </p>
      )}
    </div>
  );

  if (!conference.open) {
    return (
      <AuthCard
        title={conference.name}
        description="The call for papers for this conference has closed, so it is no longer taking new participants."
      >
        {facts}
      </AuthCard>
    );
  }

  const about =
    "Join to submit your paper. After the call closes, each participant reviews two other participants’ papers, anonymously — never their own.";

  if (session) {
    const role = session.user.role;
    if (role !== "USER" && role !== "REVIEWER") {
      return (
        <AuthCard
          title={conference.name}
          description="You are signed in as an organiser or administrator. To join as an author, sign out and use this link with an author account."
        >
          {facts}
          <Button asChild variant="outline" size="lg">
            <Link href={HOME_PATH[role]}>Back to your conferences</Link>
          </Button>
        </AuthCard>
      );
    }
    const already = await isParticipant(session.user.id, conference.id);
    return (
      <AuthCard title={conference.name} description={about}>
        {facts}
        {already ? (
          <Button asChild size="lg" className="h-10 w-full text-sm">
            <Link href="/dashboard">You have joined — go to your papers</Link>
          </Button>
        ) : (
          <form action={joinConferenceAction}>
            <input type="hidden" name="joinToken" value={token} />
            <Button type="submit" size="lg" className="h-10 w-full text-sm">
              Join this conference
            </Button>
          </form>
        )}
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title={conference.name}
      description={about}
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={`/login?next=${encodeURIComponent(`/join/${token}`)}`}
            className="text-mark font-medium underline-offset-4 hover:underline"
          >
            Sign in to join
          </Link>
        </>
      }
    >
      {facts}
      <RegisterForm joinToken={token} />
    </AuthCard>
  );
}
