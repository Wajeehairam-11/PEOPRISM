const sendFeedbackEmail = async ({
  name,
  email,
  subject,
  category,
  message,
}) => {
  const apiKey = process.env.RESEND_API_KEY;

  const feedbackEmail =
    process.env.FEEDBACK_EMAIL || "paisaura.official@gmail.com";

  const fromEmail =
    process.env.RESEND_FROM_EMAIL || "PEOPRISM Support <onboarding@resend.dev>";

  if (!apiKey) {
    throw new Error("Resend API key is not configured.");
  }

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 10000);

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [feedbackEmail],
        reply_to: email,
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
      }),
      signal: controller.signal,
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || "Resend email delivery failed."
      );
    }

    return result;
  } finally {
    clearTimeout(timeout);
  }
};

export default sendFeedbackEmail;