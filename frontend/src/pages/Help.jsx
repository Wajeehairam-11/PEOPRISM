import {
  HelpCircle,
  Mail,
  MessageCircle,
  BookOpen,
  Users,
  CalendarDays,
  BarChart3,
  ChevronDown,
  Send,
  MessageSquare,
  Info,
  X,
} from "lucide-react";

import { useState } from "react";

import { useAuth } from "../context/AuthContext";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const faqs = [
  {
    question: "How can I add a new employee?",
    answer:
      "Open the Employees page and click the Add Employee button. Fill in the required details and save the employee record. Admins can manage the entire organization, while Managers can manage employees in their assigned department.",
  },
  {
    question: "How can I manage employee attendance?",
    answer:
      "Go to the Attendance page to view attendance records and use the Check In and Check Out actions to update attendance.",
  },
  {
    question: "How do I approve leave requests?",
    answer:
      "Open Leave Management, find a pending request and select Approve or Reject. Managers can review requests within their assigned department.",
  },
  {
    question: "Where can I view workforce reports?",
    answer:
      "Visit the Reports page to view workforce statistics, department distribution, attendance summaries and performance insights. Registered Admin and Manager accounts can export reports.",
  },
  {
    question: "Can I update company information?",
    answer:
  "Admin users can open Settings and view or update Company Information. Currently, these changes are maintained within the active session.",
  },
  {
    question: "What is Guest Demo Mode?",
    answer:
      "Guest Demo Mode lets you explore PEOPRISM using sample data without creating an account. It is read-only and does not modify real employee records.",
  },
  {
    question: "How can an employee apply for leave?",
    answer:
      "Employees can open the Leaves page, submit a leave request with the required details and track its approval status.",
  },
];

function Help() {
  const { user, isGuest } = useAuth();

  const [openFaq, setOpenFaq] = useState(0);

  const [feedback, setFeedback] = useState({
    subject: "",
    category: "General Feedback",
    message: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [feedbackError, setFeedbackError] = useState("");
  const [guestNotice, setGuestNotice] = useState(false);

  // GUEST RESTRICTION

  const showGuestRestriction = () => {
    setGuestNotice(true);
    setFeedbackMessage("");
    setFeedbackError("");
  };

  // FEEDBACK INPUT HANDLER

  const handleFeedbackChange = (e) => {
    if (isGuest) {
      showGuestRestriction();
      return;
    }

    const { name, value } = e.target;

    setFeedback((prev) => ({
      ...prev,
      [name]: value,
    }));

    setFeedbackError("");
    setFeedbackMessage("");
  };

  // FEEDBACK SUBMISSION

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();

    setFeedbackMessage("");
    setFeedbackError("");

    if (isGuest) {
      showGuestRestriction();
      return;
    }

    if (submitting) return;

    const subject = feedback.subject.trim();
    const message = feedback.message.trim();

    if (!subject || !message) {
      setFeedbackError(
        "Please fill in all required fields."
      );
      return;
    }

    if (subject.length > 120) {
      setFeedbackError(
        "Subject cannot exceed 120 characters."
      );
      return;
    }

    if (message.length < 10) {
      setFeedbackError(
        "Please enter at least 10 characters in your feedback."
      );
      return;
    }

    if (message.length > 2000) {
      setFeedbackError(
        "Feedback cannot exceed 2000 characters."
      );
      return;
    }

    const token = localStorage.getItem("peoprism_token");

    if (!token) {
      setFeedbackError(
        "Your session has expired. Please login again."
      );
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch(
        `${API_BASE}/feedback`,
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },

          body: JSON.stringify({
            name: user?.name || "PEOPRISM User",
            email: user?.email || "",
            subject,
            category: feedback.category,
            message,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to submit feedback."
        );
      }

      setFeedbackMessage(
        data.emailSent === false
          ? "Your feedback has been submitted successfully. Email notification could not be sent, but your feedback has been saved."
          : "Thank you! Your feedback has been submitted successfully."
      );

      setFeedback({
        subject: "",
        category: "General Feedback",
        message: "",
      });

    } catch (error) {
      console.error("Feedback submission error:", error);

      setFeedbackError(
        error.message ||
          "Something went wrong. Please try again."
      );

    } finally {
      setSubmitting(false);
    }
  };

  // GUEST FIELD CLICK

  const guestFieldClick = () => {
    if (isGuest) {
      showGuestRestriction();
    }
  };

  return (
    <div className="help-page">

      {/* GUEST DEMO BANNER */}

      {isGuest && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "14px 18px",
            marginBottom: "24px",
            borderRadius: "12px",
            background: "#DDF2EF",
            border: "1px solid #B8E3DC",
            color: "#075E63",
          }}
        >
          <Info
            size={20}
            style={{ flexShrink: 0 }}
          />

          <div>
            <strong style={{ fontSize: "14px" }}>
              Guest Demo Mode — Sample Data
            </strong>

            <p
              style={{
                margin: "4px 0 0",
                fontSize: "12px",
                lineHeight: "1.5",
              }}
            >
              You are exploring PEOPRISM using demo mode.
              Feedback submission is available for registered users only.
            </p>
          </div>
        </div>
      )}

      {/* PAGE HEADER */}

      <div className="help-header">
        <div className="help-breadcrumb">
          WORKSPACE / HELP & SUPPORT
        </div>

        <h1>Help & Support</h1>

        <p>
          Find answers, explore resources and get help using PEOPRISM.
        </p>
      </div>

      {/* WELCOME CARD */}

      <div className="help-welcome-card">
        <div>
          <span className="help-welcome-label">
            PEOPRISM SUPPORT CENTER
          </span>

          <h2>How can we help you?</h2>

          <p>
            Explore helpful guides and frequently asked questions
            to make the most of your workspace.
          </p>
        </div>

        <div className="help-welcome-icon">
          <HelpCircle size={48} />
        </div>
      </div>

      {/* RESOURCE CARDS */}

      <div className="help-resource-grid">

        <div className="help-resource-card">
          <div className="help-resource-icon">
            <Users size={21} />
          </div>

          <h3>Employee Management</h3>

          <p>
            Learn how to manage employee records and information.
          </p>

          <span>Employee Module</span>
        </div>

        <div className="help-resource-card">
          <div className="help-resource-icon">
            <CalendarDays size={21} />
          </div>

          <h3>Attendance & Leaves</h3>

          <p>
            Understand attendance tracking and leave management.
          </p>

          <span>Attendance Module</span>
        </div>

        <div className="help-resource-card">
          <div className="help-resource-icon">
            <BarChart3 size={21} />
          </div>

          <h3>Reports & Performance</h3>

          <p>
            Explore workforce reports and performance insights.
          </p>

          <span>Reports Module</span>
        </div>

      </div>

      {/* FAQ AND CONTACT */}

      <div className="help-content-grid">

        {/* FAQ */}

        <div className="help-faq-section">
          <div className="help-section-heading">
            <div>
              <h2>Frequently Asked Questions</h2>

              <p>
                Quick answers to common questions.
              </p>
            </div>

            <BookOpen size={22} />
          </div>

          <div className="help-faq-list">
            {faqs.map((faq, index) => (
              <div
                className={`help-faq-item ${
                  openFaq === index ? "open" : ""
                }`}
                key={index}
              >
                <button
                  type="button"
                  className="help-faq-question"
                  onClick={() =>
                    setOpenFaq(
                      openFaq === index ? -1 : index
                    )
                  }
                  aria-expanded={openFaq === index}
                >
                  <span>{faq.question}</span>

                  <ChevronDown size={17} />
                </button>

                {openFaq === index && (
                  <p className="help-faq-answer">
                    {faq.answer}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* CONTACT CARD */}

        <div className="help-contact-card">
          <div className="help-contact-icon">
            <MessageCircle size={25} />
          </div>

          <h2>Still need help?</h2>

          <p>
            Share your questions, suggestions or experience
            with the PEOPRISM team.
          </p>

          <div className="help-contact-detail">
            <Mail size={17} />

            <span>PEOPRISM Support</span>
          </div>

          <div className="help-contact-note">
            Your feedback helps us improve PEOPRISM.
          </div>
        </div>

      </div>

      {/* FEEDBACK SECTION */}

      <div className="help-feedback-section">

        <div className="help-section-heading">
          <div>
            <h2>Send Us Your Feedback</h2>

            <p>
              Have a suggestion or found an issue? Let us know.
            </p>
          </div>

          <MessageSquare size={23} />
        </div>

        {/* GUEST RESTRICTION MESSAGE */}

        {isGuest && guestNotice && (
          <div
            role="alert"
            style={{
              width: "100%",
              boxSizing: "border-box",
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
              padding: "12px 14px",
              borderRadius: "10px",
              background: "#E0F5F1",
              border: "1px solid #A8DDD2",
              color: "#075E63",
              fontSize: "13px",
              lineHeight: "1.5",
              marginBottom: "18px",
            }}
          >
            <Info
              size={18}
              style={{ flexShrink: 0 }}
            />

            <span>
              This feature is available for registered users only.
              Create an account to submit your feedback.
            </span>

            <button
              type="button"
              onClick={() => setGuestNotice(false)}
              aria-label="Close message"
              style={{
                border: "none",
                background: "transparent",
                color: "#075E63",
                cursor: "pointer",
                padding: 0,
              }}
            >
              <X size={17} />
            </button>
          </div>
        )}

        {/* FEEDBACK FORM */}

        <form
          className="help-feedback-form"
          onSubmit={handleFeedbackSubmit}
        >

          <label>
            Your Name

            <input
              type="text"
              value={
                user?.name ||
                (isGuest ? "Guest User" : "")
              }
              readOnly
              onClick={guestFieldClick}
            />
          </label>

          <label>
            Email Address

            <input
              type="email"
              value={user?.email || ""}
              readOnly
              placeholder="Your registered email"
              onClick={guestFieldClick}
            />
          </label>

          <label>
            Feedback Category

            <div
              onClick={guestFieldClick}
              style={{
                width: "100%",
              }}
            >
              <select
                name="category"
                value={feedback.category}
                onChange={handleFeedbackChange}
                disabled={isGuest || submitting}
                style={{
                  width: "100%",
                  cursor: isGuest
                    ? "not-allowed"
                    : "pointer",
                }}
              >
                <option>General Feedback</option>
                <option>Bug Report</option>
                <option>Feature Request</option>
                <option>UI / Design Suggestion</option>
                <option>Other</option>
              </select>
            </div>
          </label>

          <label>
            Subject

            <input
              type="text"
              name="subject"
              value={feedback.subject}
              onChange={handleFeedbackChange}
              onClick={guestFieldClick}
              placeholder="Enter feedback subject"
              maxLength={120}
              readOnly={isGuest}
              required={!isGuest}
            />
          </label>

          <label className="help-feedback-message">
            Your Message

            <textarea
              name="message"
              value={feedback.message}
              onChange={handleFeedbackChange}
              onClick={guestFieldClick}
              placeholder="Write your feedback here..."
              rows={5}
              maxLength={2000}
              readOnly={isGuest}
              required={!isGuest}
            />

            <small
              style={{
                display: "block",
                textAlign: "right",
                color: "#71858A",
                marginTop: "5px",
              }}
            >
              {feedback.message.length}/2000 characters
            </small>
          </label>

          {/* ERROR */}

          {feedbackError && (
            <div
              className="help-feedback-error"
              role="alert"
            >
              {feedbackError}
            </div>
          )}

          {/* SUCCESS */}

          {feedbackMessage && (
            <div
              className="help-feedback-success"
              role="status"
            >
              {feedbackMessage}
            </div>
          )}

          {/* SUBMIT */}

          <button
            type="submit"
            className="help-feedback-submit"
            disabled={submitting}
            style={{
              background: "#075E63",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "10px",
              cursor: submitting
                ? "not-allowed"
                : "pointer",
              opacity: submitting ? 0.7 : 1,
            }}
          >
            <Send size={17} />

            {submitting
              ? "Submitting..."
              : "Submit Feedback"}
          </button>

        </form>
      </div>

    </div>
  );
}

export default Help;