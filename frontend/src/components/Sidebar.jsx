import { useState, useEffect, useCallback } from "react";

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
  Megaphone,
  Wallet,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Sidebar({ profileName }) {
  const navigate = useNavigate();

  const { logout, isGuest, guestView, user } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(
    window.deferredPEOPRISMInstallPrompt || null
  );

  const [isInstalled, setIsInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installMessage, setInstallMessage] = useState("");

  const role = user?.role;

  const isGuestEmployee = isGuest && guestView === "employee";
  const isGuestManagement = isGuest && !isGuestEmployee;

  // BRAND ICON
  const BrandIcon = ({ size = 42 }) => (
    <img
      src="/peoprism-icon-512.png"
      alt="PEOPRISM"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        objectFit: "cover",
        borderRadius: "11px",
        flexShrink: 0,
        display: "block",
      }}
    />
  );

  // CHECK INSTALLATION STATUS
  const checkInstalled = useCallback(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches ||
      window.navigator.standalone === true;

    setIsInstalled(standalone);

    if (standalone) {
      setInstallPrompt(null);
      setInstalling(false);
      setInstallMessage("");
      window.deferredPEOPRISMInstallPrompt = null;
    }
  }, []);

  // SYNC SAVED INSTALL PROMPT
  const syncInstallPrompt = useCallback(() => {
    const savedPrompt =
      window.deferredPEOPRISMInstallPrompt || null;

    setInstallPrompt(savedPrompt);
  }, []);

  // PWA INSTALL DETECTION
  useEffect(() => {
    checkInstalled();
    syncInstallPrompt();

    const handleBeforeInstallPrompt = (event) => {
      // Prevent automatic browser mini-infobar.
      event.preventDefault();

      // Save the native installation event.
      window.deferredPEOPRISMInstallPrompt = event;

      setInstallPrompt(event);
      setInstallMessage("");
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      setInstalling(false);
      setInstallMessage("");

      window.deferredPEOPRISMInstallPrompt = null;

      setMenuOpen(false);
    };

    window.addEventListener(
      "beforeinstallprompt",
      handleBeforeInstallPrompt
    );

    window.addEventListener(
      "peoprism-install-ready",
      syncInstallPrompt
    );

    window.addEventListener(
      "appinstalled",
      handleAppInstalled
    );

    const standaloneQuery = window.matchMedia(
      "(display-mode: standalone)"
    );

    standaloneQuery.addEventListener?.(
      "change",
      checkInstalled
    );

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );

      window.removeEventListener(
        "peoprism-install-ready",
        syncInstallPrompt
      );

      window.removeEventListener(
        "appinstalled",
        handleAppInstalled
      );

      standaloneQuery.removeEventListener?.(
        "change",
        checkInstalled
      );
    };
  }, [checkInstalled, syncInstallPrompt]);

  // MOBILE BODY SCROLL LOCK
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  // INSTALL PEOPRISM
  const handleInstall = async () => {
    if (isInstalled || installing) return;

    // Use the globally captured native prompt.
    const promptEvent =
      window.deferredPEOPRISMInstallPrompt ||
      installPrompt;

    // No browser installation event available.
    if (!promptEvent) {
      setInstallMessage(
        "Installation is not ready yet. Please refresh PEOPRISM and try again."
      );

      console.warn(
        "PEOPRISM: Native installation prompt is unavailable."
      );

      return;
    }

    try {
      setInstalling(true);
      setInstallMessage("");

      // Trigger native installation immediately.
      const promptPromise = promptEvent.prompt();

      const result = await promptEvent.userChoice;

      await promptPromise;

      if (result.outcome === "accepted") {
  setInstallMessage("PEOPRISM installation is in progress.");
  setMenuOpen(false);

  // Do not hide Install App until appinstalled fires.
  checkInstalled();
} else {
  setInstallMessage("Installation cancelled. You can try again.");
}
    } catch (error) {
      console.error(
        "PEOPRISM installation error:",
        error
      );

      setInstallMessage(
        "Unable to open the installation prompt. Please try again."
      );
    } finally {
      // Native prompt events are single-use.
      window.deferredPEOPRISMInstallPrompt = null;

      setInstallPrompt(null);
      setInstalling(false);
    }
  };

  // LOGOUT
  const handleLogout = async () => {
    try {
      await logout();

      setMenuOpen(false);

      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // ADMIN NAVIGATION
  const adminMenu = [
    { name: "Dashboard", icon: LayoutDashboard, path: "/" },
    { name: "Employees", icon: Users, path: "/employees" },
    { name: "Departments", icon: Building2, path: "/departments" },
    { name: "Attendance", icon: CalendarCheck, path: "/attendance" },
    { name: "Leave Management", icon: CalendarDays, path: "/leaves" },
    { name: "Performance", icon: TrendingUp, path: "/performance" },
    { name: "Payroll", icon: Wallet, path: "/payroll" },
    {
      name: "Reports",
      icon: ChartNoAxesCombined,
      path: "/reports",
    },
    {
      name: "Announcements",
      icon: Megaphone,
      path: "/announcements",
    },
  ];

  // MANAGER NAVIGATION
  const managerMenu = [
    { name: "Dashboard", icon: LayoutDashboard, path: "/" },
    { name: "My Team", icon: Users, path: "/employees" },
    { name: "My Department", icon: Building2, path: "/departments" },
    { name: "Attendance", icon: CalendarCheck, path: "/attendance" },
    { name: "Leave Management", icon: CalendarDays, path: "/leaves" },
    { name: "Performance", icon: TrendingUp, path: "/performance" },
    { name: "Team Payroll", icon: Wallet, path: "/payroll" },
    {
      name: "Reports",
      icon: ChartNoAxesCombined,
      path: "/reports",
    },
    {
      name: "Announcements",
      icon: Megaphone,
      path: "/announcements",
    },
  ];

  // EMPLOYEE NAVIGATION
  const employeeMenu = [
    { name: "My Dashboard", icon: LayoutDashboard, path: "/" },
    { name: "My Details", icon: UserCircle, path: "/employees" },
    { name: "My Attendance", icon: CalendarCheck, path: "/attendance" },
    { name: "My Leaves", icon: CalendarDays, path: "/leaves" },
    { name: "My Performance", icon: TrendingUp, path: "/performance" },
    { name: "My Payroll", icon: Wallet, path: "/my-payroll" },
    {
      name: "Announcements",
      icon: Megaphone,
      path: "/announcements",
    },
  ];

  // GUEST MANAGEMENT NAVIGATION
  const guestManagementMenu = [
    { name: "Dashboard", icon: LayoutDashboard, path: "/" },
    { name: "Employees", icon: Users, path: "/employees" },
    { name: "Departments", icon: Building2, path: "/departments" },
    { name: "Attendance", icon: CalendarCheck, path: "/attendance" },
    { name: "Leave Management", icon: CalendarDays, path: "/leaves" },
    { name: "Performance", icon: TrendingUp, path: "/performance" },
    {
      name: "Reports",
      icon: ChartNoAxesCombined,
      path: "/reports",
    },
    {
      name: "Announcements",
      icon: Megaphone,
      path: "/announcements",
    },
  ];

  // SELECT MENU
  const menuItems = isGuest
    ? isGuestEmployee
      ? employeeMenu.filter(
          (item) => item.path !== "/my-payroll"
        )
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

  // DISPLAY NAME
  const displayName = isGuest
    ? isGuestEmployee
      ? "Employee Preview"
      : "Management Preview"
    : profileName || user?.name || "User";

  // CLOSE MOBILE MENU
  const closeMenu = () => {
    setMenuOpen(false);
  };

  return (
    <>
      {/* MOBILE HEADER */}
      <header className="mobile-header">
        <div className="mobile-brand">
          <BrandIcon size={38} />
          <h2>PEOPRISM</h2>
        </div>

        <button
          type="button"
          className="hamburger-btn"
          onClick={() =>
            setMenuOpen((previous) => !previous)
          }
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
          aria-hidden="true"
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
          <BrandIcon size={44} />

          <div>
            <h2>PEOPRISM</h2>
            <span>People First. Progress Always.</span>
          </div>
        </div>

        {/* NAVIGATION */}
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
                  <Icon size={19} strokeWidth={1.8} />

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
          {!isInstalled && (
            <div className="sidebar-install-wrapper">
              <button
                type="button"
                className="sidebar-install-button"
                onClick={handleInstall}
                disabled={installing}
                aria-label="Install PEOPRISM"
              >
                <Download size={18} />

                <span>
                  {installing
                    ? "Opening installer..."
                    : "Install App"}
                </span>
              </button>

              {installMessage && (
                <p
                  role="status"
                  aria-live="polite"
                  style={{
                    fontSize: "12px",
                    lineHeight: "1.5",
                    margin: "6px 4px",
                    color: "var(--text-secondary, #64748b)",
                  }}
                >
                  {installMessage}
                </p>
              )}
            </div>
          )}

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