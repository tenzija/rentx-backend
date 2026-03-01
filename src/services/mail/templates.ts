export function verifyEmailTemplate(link: string) {
  return {
    subject: "Verify your email",
    html: `<p>Verify your email by clicking:</p><p><a href="${link}">${link}</a></p>`,
  };
}

export function resetPasswordTemplate(link: string) {
  return {
    subject: "Reset your password",
    html: `<p>Reset your password here:</p><p><a href="${link}">${link}</a></p>`,
  };
}

export function waitlistJoinedTemplate() {
  return {
    subject: "You are on the RealChainX waitlist",
    html: "<p>Thanks for joining the RealChainX waitlist.</p><p>We will contact you as soon as early access is available.</p>",
    text: "Thanks for joining the RealChainX waitlist. We will contact you as soon as early access is available.",
  };
}
