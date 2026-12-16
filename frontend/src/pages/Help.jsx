import {
  HelpCircle,
  Mail,
  MessageCircle,
  BookOpen,
  Users,
  CalendarDays,
  BarChart3,
  ChevronDown,
} from "lucide-react";
import { useState } from "react";

const faqs = [
  {
    question: "How can I add a new employee?",
    answer:
      "Open the Employees page and click the Add Employee button. Fill in the required details and save the employee record.",
  },
  {
    question: "How can I manage employee attendance?",
    answer:
      "Go to the Attendance page to view attendance records and use the Check In and Check Out actions to update attendance.",
  },
  {
    question: "How do I approve leave requests?",
    answer:
      "Open Leave Management, find the pending request and select Approve or Reject.",
  },
  {
    question: "Where can I view workforce reports?",
    answer:
      "Visit the Reports page to view workforce statistics, department distribution, attendance summaries and export reports.",
  },
  {
    question: "Can I update company information?",
    answer:
      "Yes. Open Settings, select Company Information, update the required fields and click Save Changes.",
  },
];

function Help() {
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="help-page">
      <div className="help-header">
        <div className="help-breadcrumb">WORKSPACE / HELP & SUPPORT</div>
        <h1>Help & Support</h1>
        <p>
          Find answers, explore resources and get help using PEOPRISM.
        </p>
      </div>

      <div className="help-welcome-card">
        <div>
          <span className="help-welcome-label">PEOPRISM SUPPORT CENTER</span>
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

      <div className="help-resource-grid">
        <div className="help-resource-card">
          <div className="help-resource-icon">
            <Users size={21} />
          </div>
          <h3>Employee Management</h3>
          <p>Learn how to manage employee records and information.</p>
          <span>Employee Module</span>
        </div>

        <div className="help-resource-card">
          <div className="help-resource-icon">
            <CalendarDays size={21} />
          </div>
          <h3>Attendance & Leaves</h3>
          <p>Understand attendance tracking and leave management.</p>
          <span>Attendance Module</span>
        </div>

        <div className="help-resource-card">
          <div className="help-resource-icon">
            <BarChart3 size={21} />
          </div>
          <h3>Reports & Performance</h3>
          <p>Explore workforce reports and performance insights.</p>
          <span>Reports Module</span>
        </div>
      </div>

      <div className="help-content-grid">
        <div className="help-faq-section">
          <div className="help-section-heading">
            <div>
              <h2>Frequently Asked Questions</h2>
              <p>Quick answers to common questions.</p>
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
                  className="help-faq-question"
                  onClick={() =>
                    setOpenFaq(openFaq === index ? -1 : index)
                  }
                >
                  <span>{faq.question}</span>
                  <ChevronDown size={17} />
                </button>

                {openFaq === index && (
                  <p className="help-faq-answer">{faq.answer}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="help-contact-card">
          <div className="help-contact-icon">
            <MessageCircle size={25} />
          </div>

          <h2>Still need help?</h2>
          <p>
            If you need further assistance, reach out to our support team.
          </p>

          <div className="help-contact-detail">
            <Mail size={17} />
            <span>support@peoprism.com</span>
          </div>

          <div className="help-contact-note">
            Our support team is here to assist you.
          </div>
        </div>
      </div>
    </div>
  );
}

export default Help;