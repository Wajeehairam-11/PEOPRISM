import { Link } from "react-router-dom";
import {
  CalendarCheck,
  CalendarDays,
  Wallet,
  Clock3,
  ArrowUpRight,
  UserRound,
  Bell,
  BriefcaseBusiness,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./EmployeeDashboard.css";

function EmployeeDashboard() {
  const { user } = useAuth();

  const cards = [
    {
      title: "Attendance",
      value: "—",
      subtitle: "Your attendance overview",
      icon: CalendarCheck,
      path: "/my-attendance",
    },
    {
      title: "Leave Balance",
      value: "—",
      subtitle: "Available leave days",
      icon: CalendarDays,
      path: "/my-leaves",
    },
    {
      title: "Monthly Salary",
      value: "—",
      subtitle: "Your payroll information",
      icon: Wallet,
      path: "/my-payroll",
    },
    {
      title: "Working Hours",
      value: "—",
      subtitle: "Your working hours",
      icon: Clock3,
      path: "/my-attendance",
    },
  ];

  const quickActions = [
    {
      title: "Mark Attendance",
      description: "Check in or check out for today.",
      icon: CalendarCheck,
      path: "/my-attendance",
    },
    {
      title: "Apply for Leave",
      description: "Submit and track your leave requests.",
      icon: CalendarDays,
      path: "/my-leaves",
    },
    {
      title: "View Payroll",
      description: "Check salary status and payment history.",
      icon: Wallet,
      path: "/my-payroll",
    },
    {
      title: "My Profile",
      description: "View your employee information.",
      icon: UserRound,
      path: "/my-profile",
    },
  ];

  return (
    <div className="page-container employee-dashboard">
      <div className="page-header">
        <div>
          <span className="dashboard-eyebrow">EMPLOYEE WORKSPACE</span>
          <h1>Welcome, {user?.name || "Employee"}!</h1>
          <p>Here's your personal workspace at PEOPRISM.</p>
        </div>

        <div className="employee-header-icon">
          <Bell size={21} />
        </div>
      </div>

      <div className="employee-welcome-card">
        <div>
          <span>YOUR WORKSPACE</span>
          <h2>People First. Progress Always.</h2>
          <p>
            Manage your attendance, leave requests, payroll and personal
            information from one place.
          </p>
        </div>

        <div className="employee-welcome-icon">
          <BriefcaseBusiness size={52} strokeWidth={1.4} />
        </div>
      </div>

      <section className="employee-stats-section">
        <div className="employee-section-heading">
          <div>
            <h2>My Overview</h2>
            <p>Your personal work summary</p>
          </div>
        </div>

        <div className="employee-stats-grid">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <Link
                to={card.path}
                className="employee-stat-card"
                key={card.title}
              >
                <div className="employee-stat-top">
                  <div className="employee-stat-icon">
                    <Icon size={21} />
                  </div>
                  <ArrowUpRight size={18} />
                </div>

                <h3>{card.value}</h3>
                <h4>{card.title}</h4>
                <p>{card.subtitle}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="employee-actions-section">
        <div className="employee-section-heading">
          <div>
            <h2>Quick Actions</h2>
            <p>Access your important employee services</p>
          </div>
        </div>

        <div className="employee-actions-grid">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                to={action.path}
                className="employee-action-card"
                key={action.title}
              >
                <div className="employee-action-icon">
                  <Icon size={23} />
                </div>

                <div>
                  <h3>{action.title}</h3>
                  <p>{action.description}</p>
                </div>

                <ArrowUpRight
                  size={19}
                  className="employee-action-arrow"
                />
              </Link>
            );
          })}
        </div>
      </section>

      <div className="employee-notice">
        <div className="employee-notice-icon">
          <UserRound size={20} />
        </div>

        <div>
          <h3>Employee Account Setup</h3>
          <p>
            Your personal employee information and work records will appear
            here once your account is linked to an employee profile by your
            organization.
          </p>
        </div>
      </div>
    </div>
  );
}

export default EmployeeDashboard;