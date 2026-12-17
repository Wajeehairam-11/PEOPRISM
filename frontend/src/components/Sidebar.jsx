import { useState, useEffect } from "react";

import {
  LayoutDashboard,
  Users,
  Building2,
  CalendarCheck,
  CalendarDays,
  TrendingUp,
  ChartNoAxesCombined,
  Settings,
  CircleHelp,
  LogOut,
  UserRound,
  Menu,
  X,
  Download,
  UserCircle,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Sidebar({ profileName }) {
  const navigate = useNavigate();

  const {
    logout,
    isGuest,
    guestView,
    user,
  } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);

  const role = user?.role;

  const isGuestEmployee = isGuest && guestView === "employee";

  const isGuestManagement = isGuest && !isGuestEmployee;

  // PWA INSTALL PROMPT

  useEffect(() => {
    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };

    const handleAppInstalled = () => {
      setInstallPrompt(null);
    };

    window.addEventListener(
      "beforeinstallprompt",
      handleBeforeInstallPrompt
    );

    window.addEventListener(
      "appinstalled",
      handleAppInstalled
    );

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );

      window.removeEventListener(
        "appinstalled",
        handleAppInstalled
      );
    };
  }, []);

  // INSTALL APP

  const handleInstall = async () => {
    if (!installPrompt) {
      alert(
        "PEOPRISM installation is not available yet. Please use your browser's Install App option when it becomes available."
      );
      return;
    }

    try {
      installPrompt.prompt();

      const result = await installPrompt.userChoice;

      if (result.outcome === "accepted") {
        setInstallPrompt(null);
      }
    } catch (error) {
      console.error("App installation error:", error);
    }
  };

  // LOGOUT

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate("/");
  };

  // ADMIN NAVIGATION

  const adminMenu = [
    {
      name: "Dashboard",
      icon: LayoutDashboard,
      path: "/",
    },
    {
      name: "Employees",
      icon: Users,
      path: "/employees",
    },
    {
      name: "Departments",
      icon: Building2,
      path: "/departments",
    },
    {
      name: "Attendance",
      icon: CalendarCheck,
      path: "/attendance",
    },
    {
      name: "Leave Management",
      icon: CalendarDays,
      path: "/leaves",
    },
    {
      name: "Performance",
      icon: TrendingUp,
      path: "/performance",
    },
    {
      name: "Reports",
      icon: ChartNoAxesCombined,
      path: "/reports",
    },
  ];

  // MANAGER NAVIGATION

  const managerMenu = [
    {
      name: "Dashboard",
      icon: LayoutDashboard,
      path: "/",
    },
    {
      name: "My Team",
      icon: Users,
      path: "/employees",
    },
    {
      name: "My Department",
      icon: Building2,
      path: "/departments",
    },
    {
      name: "Attendance",
      icon: CalendarCheck,
      path: "/attendance",
    },
    {
      name: "Leave Management",
      icon: CalendarDays,
      path: "/leaves",
    },
    {
      name: "Performance",
      icon: TrendingUp,
      path: "/performance",
    },
    {
      name: "Reports",
      icon: ChartNoAxesCombined,
      path: "/reports",
    },
  ];

  // EMPLOYEE PERSONAL PORTAL

  const employeeMenu = [
    {
      name: "My Dashboard",
      icon: LayoutDashboard,
      path: "/",
    },
    {
      name: "My Details",
      icon: UserCircle,
      path: "/employees",
    },
    {
      name: "My Attendance",
      icon: CalendarCheck,
      path: "/attendance",
    },
    {
      name: "My Leaves",
      icon: CalendarDays,
      path: "/leaves",
    },
    {
      name: "My Performance",
      icon: TrendingUp,
      path: "/performance",
    },
  ];

  // GUEST MANAGEMENT PREVIEW

  const guestManagementMenu = [
    {
      name: "Dashboard",
      icon: LayoutDashboard,
      path: "/",
    },
    {
      name: "Employees",
      icon: Users,
      path: "/employees",
    },
    {
      name: "Departments",
      icon: Building2,
      path: "/departments",
    },
    {
      name: "Attendance",
      icon: CalendarCheck,
      path: "/attendance",
    },
    {
      name: "Leave Management",
      icon: CalendarDays,
      path: "/leaves",
    },
    {
      name: "Performance",
      icon: TrendingUp,
      path: "/performance",
    },
    {
      name: "Reports",
      icon: ChartNoAxesCombined,
      path: "/reports",
    },
  ];

  // SELECT MENU BY ROLE / PREVIEW

  const menuItems = isGuest
    ? isGuestEmployee
      ? employeeMenu
      : guestManagementMenu
    : role === "Admin"
    ? adminMenu
    : role === "Manager"
    ? managerMenu
    : employeeMenu;

  // DISPLAY ROLE

  const displayRole = isGuest
    ? isGuestEmployee
      ? "Employee Preview"
      : "Management Preview"
    : role === "Admin"
    ? "Administrator"
    : role === "Manager"
    ? "Department Manager"
    : "Employee";

  // PROFILE NAME

  const displayName = isGuest
    ? isGuestEmployee
      ? "Employee Preview"
      : "Management Preview"
    : profileName || user?.name || "User";

  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <>
      {/* MOBILE HEADER */}

      <header className="mobile-header">
        <div className="mobile-brand">
          <div className="brand-logo">P</div>

          <h2>PEOPRISM</h2>
        </div>

        <button
          type="button"
          className="hamburger-btn"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? (
            <X size={25} />
          ) : (
            <Menu size={25} />
          )}
        </button>
      </header>

      {/* MOBILE OVERLAY */}

      {menuOpen && (
        <div
          className="sidebar-overlay"
          onClick={closeMenu}
        />
      )}

      {/* SIDEBAR */}

      <aside
        className={`sidebar ${
          menuOpen ? "sidebar-open" : ""
        }`}
      >

        {/* BRAND */}

        <div className="sidebar-brand">
          <div className="brand-logo">P</div>

          <div>
            <h2>PEOPRISM</h2>

            <span>
              People First. Progress Always.
            </span>
          </div>
        </div>

        {/* WORKSPACE NAVIGATION */}

        <div className="sidebar-section">
          <p className="sidebar-label">
            {isGuestEmployee
              ? "PERSONAL WORKSPACE"
              : isGuestManagement
              ? "DEMO WORKSPACE"
              : "WORKSPACE"}
          </p>

          <nav className="sidebar-menu">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  end={item.path === "/"}
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    isActive
                      ? "sidebar-link active"
                      : "sidebar-link"
                  }
                >
                  <Icon
                    size={19}
                    strokeWidth={1.8}
                  />

                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* BOTTOM SECTION */}

        <div className="sidebar-bottom">

          {/* SETTINGS */}

          {!isGuestEmployee && (
            <NavLink
              to="/settings"
              onClick={closeMenu}
              className={({ isActive }) =>
                isActive
                  ? "sidebar-link active"
                  : "sidebar-link"
              }
            >
              <Settings size={19} />

              <span>Settings</span>
            </NavLink>
          )}

          {/* HELP */}

          <NavLink
            to="/help"
            onClick={closeMenu}
            className={({ isActive }) =>
              isActive
                ? "sidebar-link active"
                : "sidebar-link"
            }
          >
            <CircleHelp size={19} />

            <span>Help & Support</span>
          </NavLink>

          {/* INSTALL APP */}

          <button
            type="button"
            className="sidebar-install-button"
            onClick={handleInstall}
          >
            <Download size={18} />

            <span>Install App</span>
          </button>

          {/* PROFILE */}

          <div className="sidebar-profile">

            <div className="profile-avatar">
              <UserRound size={20} />
            </div>

            <div className="profile-info">
              <h4>{displayName}</h4>

              <span>{displayRole}</span>
            </div>

            {/* LOGOUT */}

            <button
              type="button"
              className="logout-button"
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
            >
              <LogOut size={18} />
            </button>

          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;