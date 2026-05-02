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

interface EmailVerificationProps {
  name: string;
  verifyUrl: string;
}

export function EmailVerificationEmail({ name, verifyUrl }: EmailVerificationProps) {
  return (
    <Html>
      <Head />
      <Preview>Verify your EBOS account email</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Text style={logoStyle}>EBOS</Text>
          <Heading style={headingStyle}>Verify your email, {name}</Heading>
          <Text style={textStyle}>
            Click the button below to verify your email address and activate
            your EBOS account. This link expires in 24 hours.
          </Text>
          <Section style={{ marginTop: "24px" }}>
            <Link href={verifyUrl} style={buttonStyle}>
              Verify email
            </Link>
          </Section>
          <Text style={{ ...textStyle, marginTop: "24px", fontSize: "11px", color: "#94a3b8" }}>
            If you did not create an EBOS account, you can safely ignore this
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

export default EmailVerificationEmail;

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
