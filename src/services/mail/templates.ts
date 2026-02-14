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
