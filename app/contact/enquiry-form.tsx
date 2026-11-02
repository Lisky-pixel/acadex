"use client";

import { Send } from "lucide-react";
import { useActionState } from "react";
import { contactAction } from "@/app/contact/actions";
import { Field, FormError, FormMessage, SelectField, TextAreaField } from "@/components/form";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/auth/schemas";

const INITIAL: FormState = {};

export function EnquiryForm({
  name,
  email,
  topic,
  topics,
}: {
  name: string;
  email: string;
  topic: string;
  topics: Array<{ value: string; label: string }>;
}) {
  const [state, action, pending] = useActionState(contactAction, INITIAL);

  if (state.success) {
    return (
      <FormMessage tone="success">
        Thank you. Your enquiry has been sent, and we will reply by email.
      </FormMessage>
    );
  }

  return (
    <form action={action} className="space-y-5">
      <FormError state={state} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
        <Field
          name="name"
          label="Your name"
          autoComplete="name"
          state={state}
          defaultValue={state.values?.name ?? name}
        />
        <Field
          name="email"
          label="Your email"
          type="email"
          autoComplete="email"
          state={state}
          defaultValue={state.values?.email ?? email}
        />
      </div>
      <SelectField
        name="topic"
        label="What is it about?"
        state={state}
        initial={topic}
        options={topics}
      />
      <Field
        name="organisation"
        label="Institution or organisation (optional)"
        autoComplete="organization"
        required={false}
        state={state}
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Field
          name="conference"
          label="Conference name (optional)"
          required={false}
          state={state}
        />
        <Field
          name="expectedPapers"
          label="Papers expected (optional)"
          inputMode="numeric"
          required={false}
          state={state}
        />
      </div>
      <TextAreaField
        name="message"
        label="Your message"
        rows={6}
        state={state}
        required
        hint="Your dates, your audience, anything you would like us to know."
      />
      <Button type="submit" size="lg" className="h-10 px-4 text-sm" disabled={pending}>
        <Send aria-hidden />
        {pending ? "Sending…" : "Send enquiry"}
      </Button>
    </form>
  );
}
