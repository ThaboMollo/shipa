import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

interface PasswordResetEmailProps {
  name: string;
  resetUrl: string;
}

export function PasswordResetEmail({ name, resetUrl }: PasswordResetEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Reset your EBOS password</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Text style={logoStyle}>EBOS</Text>
          <Heading style={headingStyle}>Reset your password, {name}</Heading>
          <Text style={textStyle}>
            We received a request to reset your EBOS password. Click below to
            set a new password. This link expires in 1 hour.
          </Text>
          <Section style={{ marginTop: "24px" }}>
            <Link href={resetUrl} style={buttonStyle}>
              Reset password
            </Link>
          </Section>
          <Text style={{ ...textStyle, marginTop: "24px", fontSize: "11px", color: "#94a3b8" }}>
            If you did not request a password reset, you can safely ignore this
            email.
          </Text>
          <Hr style={hrStyle} />
          <Text style={footerStyle}>
            EBOS Commerce Platform · noreply@ebos.co.za
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default PasswordResetEmail;

const bodyStyle = {
  backgroundColor: "#f8fafc",
  fontFamily: "Inter, system-ui, sans-serif",
};

const containerStyle = {
  maxWidth: "560px",
  margin: "40px auto",
  backgroundColor: "#ffffff",
  borderRadius: "8px",
  border: "1px solid #e2e8f0",
  padding: "40px",
};

const logoStyle = {
  fontSize: "13px",
  fontWeight: "700",
  color: "#3b82f6",
  marginBottom: "24px",
};

const headingStyle = {
  fontSize: "20px",
  fontWeight: "700",
  color: "#0f172a",
  margin: "0 0 16px",
};

const textStyle = {
  fontSize: "13px",
  color: "#374151",
  lineHeight: "1.6",
};

const buttonStyle = {
  backgroundColor: "#3b82f6",
  color: "#ffffff",
  padding: "10px 20px",
  borderRadius: "6px",
  fontSize: "13px",
  fontWeight: "600",
  textDecoration: "none",
  display: "inline-block",
};

const hrStyle = {
  borderColor: "#e2e8f0",
  margin: "24px 0 16px",
};

const footerStyle = {
  fontSize: "11px",
  color: "#94a3b8",
};
