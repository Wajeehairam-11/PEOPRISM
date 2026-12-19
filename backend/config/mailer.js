const sendFeedbackEmail = async ({
  name,
  email,
  subject,
  category,
  message,
  recipient,
  companyName = "PEOPRISM",
}) => {
  const apiKey = process.env.RESEND_API_KEY;

  const fromEmail =
    process.env.RESEND_FROM_EMAIL ||
    "PEOPRISM Support <onboarding@resend.dev>";

  if (!apiKey) {
    throw new Error("Resend API key is not configured.");
  }

  if (
    !recipient ||
    typeof recipient !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient.trim())
  ) {
    throw new Error(
      "A valid feedback notification recipient is required."
    );
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("A valid sender email is required.");
  }

  const safeSubject = subject.replace(/[\r\n]/g, " ");
  const safeCompanyName = companyName.replace(/[\r\n]/g, " ");

  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, 10000);

  try {
    const response = await fetch(
      "https://api.resend.com/emails",
      {
        method: "POST",

        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          from: fromEmail,

          to: [recipient.trim()],

          reply_to: email,

          subject: `${safeCompanyName} Feedback: ${safeSubject}`,

          text: `
New Feedback Received

Company: ${safeCompanyName}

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
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || "Resend email delivery failed."
      );
    }

    return result;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Feedback email request timed out.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

export default sendFeedbackEmail;