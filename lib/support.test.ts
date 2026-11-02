// @vitest-environment node
import { describe, expect, it } from "vitest";
import { contactSchema } from "@/lib/support";

const enquiry = {
  name: "Ama Mensah",
  email: " Ama@Example.org ",
  organisation: "",
  conference: "",
  expectedPapers: "",
  topic: "organising",
  message: "We would like to run our call for papers here.",
};

describe("an enquiry", () => {
  it("leaves the optional details empty when they are", () => {
    expect(contactSchema.parse(enquiry)).toMatchObject({
      email: "ama@example.org",
      organisation: null,
      conference: null,
      expectedPapers: null,
    });
  });

  it("takes the papers expected as a whole number", () => {
    expect(contactSchema.parse({ ...enquiry, expectedPapers: " 120 " }).expectedPapers).toBe(120);
    for (const wrong of ["0", "-3", "12.5", "lots"]) {
      expect(contactSchema.safeParse({ ...enquiry, expectedPapers: wrong }).success).toBe(false);
    }
  });

  it("needs a known topic", () => {
    expect(contactSchema.safeParse({ ...enquiry, topic: "reviewing" }).success).toBe(false);
  });
});
