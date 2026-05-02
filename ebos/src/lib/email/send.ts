import { Resend } from "resend";
import { type ReactElement } from "react";

function getResend() {
  return new Resend(process.env.RESEND_API_KEY ?? "");
}

export async function sendEmail({
  to,
  subject,
  react,
}: {
  to: string;
  subject: string;
  react: ReactElement;
}) {
  const resend = getResend();
  const { data, error } = await resend.emails.send({
    from: "EBOS <noreply@ebos.co.za>",
    to,
    subject,
    react,
  });

  if (error) {
    throw new Error(`Failed to send email: ${error.message}`);
  }

  return data;
}
