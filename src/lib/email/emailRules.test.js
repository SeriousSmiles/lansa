import { describe, expect, it } from "vitest";
import { describePerson } from "../../../supabase/functions/_shared/emailPeople.ts";
import { generateMatchCreatedEmail, generateEmployerInterestEmail } from "../../../supabase/functions/_shared/emailTemplates.ts";
import { otherPartyId, shouldSendAudienceNotification } from "../../../supabase/functions/send-chat-email/notificationAudience.ts";

const card = (p) => (p.displayName ? { name: p.displayName, subtitle: p.subtitle, image: p.image } : null);

describe("who an email names", () => {
  it("shows an employer whose own name is blank by their company name", () => {
    const employer = describePerson({ userId: "e", userType: "employer", profileName: "  ", orgName: "Lansa", businessName: "Marketing Company" });
    expect(employer.displayName).toBe("Lansa");
    expect(employer.greeting).toBe("Lansa");
    const email = generateMatchCreatedEmail({ recipientName: "John", other: card(employer), threadUrl: "/chat/1" });
    expect(email.subject).toBe("You and Lansa matched on Lansa");
    expect(email.html).toContain("You and Lansa matched");
  });

  it("never leaves a gap where a name should be", () => {
    const unknown = describePerson({ userId: "x", userType: "employer", profileName: "   " });
    expect(unknown.displayName).toBeNull();
    expect(unknown.greeting).toBe("there");
    const toSeeker = generateMatchCreatedEmail({ recipientName: " ", other: card(unknown), threadUrl: "/chat" });
    expect(toSeeker.subject).toBe("You matched with an employer on Lansa");
    expect(toSeeker.html).toContain("Hi there,");
    expect(toSeeker.html).not.toMatch(/You and\s+matched/);
    const toEmployer = generateMatchCreatedEmail({ recipientName: "Lansa", recipientIsEmployer: true, other: null, threadUrl: "/chat" });
    expect(toEmployer.subject).toBe("You matched with a candidate on Lansa");
    expect(generateEmployerInterestEmail({ recipientName: "John", employer: null, dashboardUrl: "/dashboard" }).subject)
      .toBe("An employer is interested in your profile");
  });

  it("shows a job seeker by their own name and greets them by first name", () => {
    const seeker = describePerson({ userId: "s", userType: "job_seeker", profileName: " John  Nathan Stephens ", title: "Designer" });
    expect(seeker.displayName).toBe("John Nathan Stephens");
    expect(seeker.greeting).toBe("John");
    expect(seeker.subtitle).toBe("Designer");
  });

  it("escapes names so they cannot change the email", () => {
    const email = generateMatchCreatedEmail({ recipientName: "A", other: { name: "<b>Evil</b> & Co" }, threadUrl: "/chat" });
    expect(email.html).not.toContain("<b>Evil</b>");
    expect(email.html).toContain("&lt;b&gt;Evil&lt;/b&gt; &amp; Co");
  });
});

describe("who gets an email", () => {
  it("emails both sides of a match, each about the other, never about themselves", () => {
    expect(shouldSendAudienceNotification("match_created", "seeker", "employer", "job_seeker", "employer")).toBe(true);
    expect(shouldSendAudienceNotification("match_created", "employer", "seeker", "employer", "job_seeker")).toBe(true);
    expect(shouldSendAudienceNotification("match_created", "seeker", "seeker", "job_seeker", "job_seeker")).toBe(false);
    expect(shouldSendAudienceNotification("match_created", "seeker", null, "job_seeker", null)).toBe(false);
  });

  it("does not email the person who did the accepting", () => {
    expect(shouldSendAudienceNotification("chat_request_accepted", "requester", "accepter", "employer", "job_seeker", { other_user_id: "accepter" })).toBe(true);
    expect(shouldSendAudienceNotification("chat_request_accepted", "accepter", "requester", "job_seeker", "employer", { skip_email: true })).toBe(false);
  });

  it("sends employer interest only to a job seeker, from an employer", () => {
    for (const type of ["employer_interest_received", "employer_nudge_received"]) {
      expect(shouldSendAudienceNotification(type, "s", "e", "job_seeker", "employer")).toBe(true);
      expect(shouldSendAudienceNotification(type, "e", "s", "employer", "job_seeker")).toBe(false);
      expect(shouldSendAudienceNotification(type, "s", "s2", "job_seeker", "job_seeker")).toBe(false);
    }
  });

  it("sends application emails only to the hiring side", () => {
    expect(shouldSendAudienceNotification("job_application_received", "e", "s", "employer", "job_seeker")).toBe(true);
    expect(shouldSendAudienceNotification("job_application_received", "s2", "s", "job_seeker", "job_seeker")).toBe(false);
  });

  it("reads the other person from the notification itself", () => {
    expect(otherPartyId("match_created", { other_user_id: "b" })).toBe("b");
    expect(otherPartyId("employer_interest_received", { employer_id: "e", other_user_id: "zzz" })).toBe("e");
    expect(otherPartyId("job_application_received", { applicant_id: "a" })).toBe("a");
    expect(otherPartyId("match_created", {})).toBeNull();
  });
});
