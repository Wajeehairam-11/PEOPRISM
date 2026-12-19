import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";

import { useAuth } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import Auth from "./pages/Auth";

import Dashboard from "./pages/Dashboard";
import EmployeeDashboard from "./pages/EmployeeDashboard";
import Employees from "./pages/Employees";
import Departments from "./pages/Departments";
import Attendance from "./pages/Attendance";
import Leaves from "./pages/Leaves";
import Performance from "./pages/Performance";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Help from "./pages/Help";
import Announcements from "./pages/Announcements";
import Payroll from "./pages/Payroll";

import "./App.css";

function App() {
  const {
    user,
    role,
    isGuest,
    guestView,
    switchGuestView,
    loading,
  } = useAuth();

  const [adminProfile, setAdminProfile] = useState({
    name: user?.name || "Admin User",
    email: user?.email || "",
    role: role || "Admin",
    phone: "",
  });

  // KEEP PROFILE SYNCHRONIZED WITH LOGGED-IN USER
  useEffect(() => {
    if (user) {
      setAdminProfile((previous) => ({
        ...previous,
        name: user.name || previous.name,
        email: user.email || "",
        role: user.role || "Employee",
      }));
    }
  }, [user]);

  // LOADING
  if (loading) {
    return (
      <div className="auth-page">
        <h2 style={{ color: "#075E63" }}>
          Loading PEOPRISM...
        </h2>
      </div>
    );
  }

  // AUTHENTICATION
  if (!user && !isGuest) {
    return <Auth />;
  }

  const isAdmin = role === "Admin";
  const isManager = role === "Manager";
  const isEmployee = role === "Employee";

  const activeGuestView = guestView || "management";

  const isEmployeeView =
    isEmployee ||
    (isGuest && activeGuestView === "employee");

  // ROLE-BASED PAGE ACCESS
  const allowedPages = {
    Admin: [
      "/",
      "/employees",
      "/departments",
      "/attendance",
      "/leaves",
      "/performance",
      "/reports",
      "/payroll",
      "/settings",
      "/help",
      "/announcements",
    ],

    Manager: [
      "/",
      "/employees",
      "/departments",
      "/attendance",
      "/leaves",
      "/performance",
      "/reports",
      "/payroll",
      "/settings",
      "/help",
      "/announcements",
    ],

    Employee: [
      "/",
      "/employees",
      "/attendance",
      "/leaves",
      "/performance",
      "/my-payroll",
      "/help",
      "/announcements",
    ],

    GuestManagement: [
      "/",
      "/employees",
      "/departments",
      "/attendance",
      "/leaves",
      "/performance",
      "/reports",
      "/settings",
      "/help",
      "/announcements",
    ],

    GuestEmployee: [
      "/",
      "/employees",
      "/attendance",
      "/leaves",
      "/performance",
      "/help",
      "/announcements",
    ],
  };

  const currentRole = isGuest
    ? activeGuestView === "employee"
      ? "GuestEmployee"
      : "GuestManagement"
    : role;

  const accessiblePages =
    allowedPages[currentRole] || ["/"];

  const canAccess = (path) =>
    accessiblePages.includes(path);

  // PROTECTED PAGE
  const ProtectedPage = ({ path, children }) => {
    if (!canAccess(path)) {
      return <Navigate to="/" replace />;
    }

    return children;
  };

  // PROFILE INFORMATION
  const profileName = isGuest
    ? activeGuestView === "employee"
      ? "Employee Preview"
      : "Management Preview"
    : user?.name || "User";

  const profileRole = isGuest
    ? "Guest Preview"
    : isAdmin
    ? "Administrator"
    : isManager
    ? "Department Manager"
    : isEmployee
    ? "Employee"
    : "User";

  return (
    <div className="app-layout">

      {/* SIDEBAR */}
      <Sidebar
        profileName={profileName}
        profileRole={profileRole}
      />

      <main className="main-content">

        {/* GUEST PREVIEW BANNER */}
        {isGuest && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "12px",
              padding: "12px 18px",
              margin: "0 0 20px",
              borderRadius: "12px",
              background: "#E5F5F2",
              border: "1px solid #B8E5DC",
            }}
          >
            <div>
              <strong
                style={{
                  display: "block",
                  color: "#075E63",
                  fontSize: "14px",
                }}
              >
                Guest Preview Mode
              </strong>

              <span
                style={{
                  color: "#557572",
                  fontSize: "12px",
                }}
              >
                Explore PEOPRISM using demo data.
              </span>
            </div>

            <div
              style={{
                display: "flex",
                gap: "8px",
                flexWrap: "wrap",
              }}
            >
              <button
                type="button"
                onClick={() =>
                  switchGuestView("management")
                }
                disabled={
                  activeGuestView === "management"
                }
                style={{
                  padding: "9px 13px",
                  borderRadius: "8px",
                  border: "1px solid #075E63",
                  background:
                    activeGuestView === "management"
                      ? "#075E63"
                      : "#FFFFFF",
                  color:
                    activeGuestView === "management"
                      ? "#FFFFFF"
                      : "#075E63",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Management Preview
              </button>

              <button
                type="button"
                onClick={() =>
                  switchGuestView("employee")
                }
                disabled={
                  activeGuestView === "employee"
                }
                style={{
                  padding: "9px 13px",
                  borderRadius: "8px",
                  border: "1px solid #075E63",
                  background:
                    activeGuestView === "employee"
                      ? "#075E63"
                      : "#FFFFFF",
                  color:
                    activeGuestView === "employee"
                      ? "#FFFFFF"
                      : "#075E63",
                  cursor: "pointer",
                  fontWeight: 600,
                }}
              >
                Employee Preview
              </button>
            </div>
          </div>
        )}

        {/* APPLICATION ROUTES */}
        <Routes>

          {/* ROLE-BASED DASHBOARD */}
          <Route
            path="/"
            element={
              isEmployeeView ? (
                <EmployeeDashboard />
              ) : (
                <Dashboard
                  profileName={profileName}
                />
              )
            }
          />

          {/* EMPLOYEES / MY DETAILS */}
          <Route
            path="/employees"
            element={
              <ProtectedPage path="/employees">
                <Employees />
              </ProtectedPage>
            }
          />

          <Route
            path="/my-profile"
            element={
              <ProtectedPage path="/employees">
                <Employees />
              </ProtectedPage>
            }
          />

          {/* DEPARTMENTS */}
          <Route
            path="/departments"
            element={
              <ProtectedPage path="/departments">
                <Departments />
              </ProtectedPage>
            }
          />

          {/* ATTENDANCE */}
          <Route
            path="/attendance"
            element={
              <ProtectedPage path="/attendance">
                <Attendance />
              </ProtectedPage>
            }
          />

          <Route
            path="/my-attendance"
            element={
              <ProtectedPage path="/attendance">
                <Attendance />
              </ProtectedPage>
            }
          />

          {/* LEAVES */}
          <Route
            path="/leaves"
            element={
              <ProtectedPage path="/leaves">
                <Leaves />
              </ProtectedPage>
            }
          />

          <Route
            path="/my-leaves"
            element={
              <ProtectedPage path="/leaves">
                <Leaves />
              </ProtectedPage>
            }
          />

          {/* PERFORMANCE */}
          <Route
            path="/performance"
            element={
              <ProtectedPage path="/performance">
                <Performance />
              </ProtectedPage>
            }
          />

          {/* REPORTS */}
          <Route
            path="/reports"
            element={
              <ProtectedPage path="/reports">
                <Reports />
              </ProtectedPage>
            }
          />

          {/* PAYROLL - ADMIN AND MANAGER */}
          <Route
            path="/payroll"
            element={
              <ProtectedPage path="/payroll">
                <Payroll />
              </ProtectedPage>
            }
          />

          {/* MY PAYROLL - EMPLOYEE */}
          <Route
            path="/my-payroll"
            element={
              <ProtectedPage path="/my-payroll">
                <Payroll />
              </ProtectedPage>
            }
          />

          {/* SETTINGS */}
          <Route
            path="/settings"
            element={
              <ProtectedPage path="/settings">
                <Settings
                  profile={adminProfile}
                  setProfile={setAdminProfile}
                />
              </ProtectedPage>
            }
          />

          {/* HELP */}
          <Route
            path="/help"
            element={
              <ProtectedPage path="/help">
                <Help />
              </ProtectedPage>
            }
          />

          {/* ANNOUNCEMENTS */}
          <Route
            path="/announcements"
            element={
              <ProtectedPage path="/announcements">
                <Announcements />
              </ProtectedPage>
            }
          />

          {/* INVALID ROUTES */}
          <Route
            path="*"
            element={
              <Navigate to="/" replace />
            }
          />

        </Routes>
      </main>
    </div>
  );
}

export default App;