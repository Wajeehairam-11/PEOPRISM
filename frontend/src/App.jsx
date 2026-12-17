import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";

import { useAuth } from "./context/AuthContext";
import Sidebar from "./components/Sidebar";
import Auth from "./pages/Auth";

import Dashboard from "./pages/Dashboard";
import Employees from "./pages/Employees";
import Departments from "./pages/Departments";
import Attendance from "./pages/Attendance";
import Leaves from "./pages/Leaves";
import Performance from "./pages/Performance";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Help from "./pages/Help";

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

  if (loading) {
    return (
      <div className="auth-page">
        <h2 style={{ color: "#075E63" }}>
          Loading PEOPRISM...
        </h2>
      </div>
    );
  }

  if (!user && !isGuest) {
    return <Auth />;
  }

  const isAdmin = role === "Admin";
  const isManager = role === "Manager";
  const isEmployee = role === "Employee";

  const activeGuestView = guestView || "management";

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
      "/settings",
      "/help",
    ],

    Manager: [
      "/",
      "/employees",
      "/departments",
      "/attendance",
      "/leaves",
      "/performance",
      "/reports",
      "/settings",
      "/help",
    ],

    Employee: [
      "/",
      "/employees",
      "/attendance",
      "/leaves",
      "/performance",
      "/settings",
      "/help",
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
    ],

    GuestEmployee: [
      "/",
      "/employees",
      "/attendance",
      "/leaves",
      "/performance",
      "/help",
    ],
  };

  const currentRole = isGuest
    ? activeGuestView === "employee"
      ? "GuestEmployee"
      : "GuestManagement"
    : role;

  const accessiblePages = allowedPages[currentRole] || ["/"];

  const canAccess = (path) =>
    accessiblePages.includes(path);

  const ProtectedPage = ({ path, children }) => {
    if (!canAccess(path)) {
      return <Navigate to="/" replace />;
    }

    return children;
  };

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
      <Sidebar
        profileName={profileName}
        profileRole={profileRole}
      />

      <main className="main-content">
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
                Explore PEOPRISM without creating an account.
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
                onClick={() => switchGuestView("management")}
                disabled={activeGuestView === "management"}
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
                onClick={() => switchGuestView("employee")}
                disabled={activeGuestView === "employee"}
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

        <Routes>
          <Route
            path="/"
            element={
              <Dashboard profileName={profileName} />
            }
          />

          <Route
            path="/employees"
            element={
              <ProtectedPage path="/employees">
                <Employees />
              </ProtectedPage>
            }
          />

          <Route
            path="/departments"
            element={
              <ProtectedPage path="/departments">
                <Departments />
              </ProtectedPage>
            }
          />

          <Route
            path="/attendance"
            element={
              <ProtectedPage path="/attendance">
                <Attendance />
              </ProtectedPage>
            }
          />

          <Route
            path="/leaves"
            element={
              <ProtectedPage path="/leaves">
                <Leaves />
              </ProtectedPage>
            }
          />

          <Route
            path="/performance"
            element={
              <ProtectedPage path="/performance">
                <Performance />
              </ProtectedPage>
            }
          />

          <Route
            path="/reports"
            element={
              <ProtectedPage path="/reports">
                <Reports />
              </ProtectedPage>
            }
          />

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

          <Route
            path="/help"
            element={
              <ProtectedPage path="/help">
                <Help />
              </ProtectedPage>
            }
          />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;