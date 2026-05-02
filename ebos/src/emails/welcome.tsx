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

interface WelcomeEmailProps {
  name: string;
}

export function WelcomeEmail({ name }: WelcomeEmailProps) {
  return (
    <Html>
      <Head />
      <Preview>Welcome to EBOS — your store is ready</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Text style={logoStyle}>EBOS</Text>
          <Heading style={headingStyle}>Welcome, {name}</Heading>
          <Text style={textStyle}>
            Your EBOS store is set up and ready. Log in to complete your store
            branding and start adding products.
          </Text>
          <Section style={{ marginTop: "24px" }}>
            <Link href={process.env.NEXTAUTH_URL ?? "https://ebos.co.za"} style={buttonStyle}>
              Go to dashboard
            </Link>
          </Section>
          <Hr style={hrStyle} />
          <Text style={footerStyle}>
            EBOS Commerce Platform · noreply@ebos.co.za
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export default WelcomeEmail;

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
  margin: "32px 0 16px",
};

const footerStyle = {
  fontSize: "11px",
  color: "#94a3b8",
};
