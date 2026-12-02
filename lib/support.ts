import { z } from "zod";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { env } from "@/lib/env";

/**
 * The enquiry form on the contact page. An enquiry is emailed to every active
 * administrator, with the sender's address in the body, so answering is just
 * replying to them.
 */

export const ENQUIRY_TOPICS = {
  call: "Book a call",
  organising: "Running a conference on Acadex",
  pricing: "Pricing and invoices",
  demo: "A demonstration",
  account: "Signing in or my account",
  other: "Something else",
} as const;

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null);

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(100),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter your email address, so we can reply.").max(254)),
  organisation: optional(200),
  conference: optional(200),
  expectedPapers: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (/^[0-9]{1,6}$/.test(value) && Number(value) > 0),
      "Enter a whole number of papers, or leave it empty.",
    )
    .transform((value) => (value === "" ? null : Number(value))),
  topic: z.enum(Object.keys(ENQUIRY_TOPICS) as [keyof typeof ENQUIRY_TOPICS], "Choose a topic."),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more.")
    .max(4000, "Keep your message under 4,000 characters."),
});

export type ContactInput = z.infer<typeof contactSchema>;

export async function sendContactMessage(input: ContactInput): Promise<void> {
  const admins = await db.user.findMany({
    where: { role: "ADMIN", status: "ACTIVE" },
    select: { email: true },
  });

  const topic = ENQUIRY_TOPICS[input.topic];
  const details = [
    input.organisation && `Organisation: ${input.organisation}`,
    input.conference && `Conference: ${input.conference}`,
    input.expectedPapers !== null && `Papers expected: ${input.expectedPapers}`,
  ].filter((line): line is string => typeof line === "string");

  for (const admin of admins) {
    await sendEmail(
      {
        to: admin.email,
        subject: `Enquiry: ${topic} — ${input.name}`,
        text: [
          `${input.name} <${input.email}> wrote through the contact page of ${env.APP_NAME}:`,
          "",
          `Topic: ${topic}`,
          ...details,
          "",
          input.message,
          "",
          `Reply to them at ${input.email}.`,
        ].join("\n"),
      },
      "support",
    ).catch((error) => console.error("An enquiry could not be emailed", error));
  }
}
