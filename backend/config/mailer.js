import nodemailer from "nodemailer";

const sendFeedbackEmail = async ({
  name,
  email,
  subject,
  category,
  message,
}) => {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  // Configurable recipient with temporary fallback
  const feedbackEmail =
    process.env.FEEDBACK_EMAIL || "paisaura.official@gmail.com";

  if (!smtpUser || !smtpPass) {
    throw new Error("Email service is not configured.");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  const mailOptions = {
    from: `"PEOPRISM Support" <${smtpUser}>`,
    to: feedbackEmail,
    replyTo: email,

    subject: `PEOPRISM Feedback: ${subject.replace(/[\r\n]/g, " ")}`,

    text: `
New Feedback Received - PEOPRISM

Name: ${name}
Email: ${email}
Category: ${category}
Subject: ${subject}

Message:
${message}

--------------------------------
PEOPRISM - People First. Progress Always.
    `,
  };

  return transporter.sendMail(mailOptions);
};

export default sendFeedbackEmail;