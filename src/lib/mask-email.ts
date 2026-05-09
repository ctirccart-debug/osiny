export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const maskedLocal = local[0] + "***";
  return maskedLocal + "@" + domain;
}
