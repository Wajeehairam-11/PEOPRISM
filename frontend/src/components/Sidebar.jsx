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
  Megaphone,
  Wallet,
  Share,
  PlusSquare,
  MoreVertical,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// INSTALL INSTRUCTIONS
function InstallGuide({ onClose }) {
  const ua = navigator.userAgent;

  const isIOS =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === "MacIntel" &&
      navigator.maxTouchPoints > 1);

  const isSamsung = /SamsungBrowser/i.test(ua);

  const isAndroid = /Android/i.test(ua);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 999999,
        background: "rgba(0,0,0,0.65)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-guide-title"
        onClick={(event) => event.stopPropagation()}
        style={{
          position: "relative",
          width: "100%",
          maxWidth: "390px",
          background: "#ffffff",
          color: "#075E63",
          padding: "28px",
          borderRadius: "20px",
          boxShadow: "0 15px 50px rgba(0,0,0,0.25)",
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close installation guide"
          style={{
            position: "absolute",
            top: "15px",
            right: "15px",
            border: "none",
            background: "transparent",
            cursor: "pointer",
            color: "#075E63",
          }}
        >
          <X size={23} />
        </button>

        <div style={{ textAlign: "center" }}>
          <Download size={38} />

          <h2
            id="install-guide-title"
            style={{ margin: "12px 0 8px" }}
          >
            Install PEOPRISM
          </h2>

          <p style={{ color: "#666", lineHeight: 1.6 }}>
            Add PEOPRISM to your home screen for quick
            access to your employee workspace.
          </p>
        </div>

        {isIOS ? (
          <div style={{ marginTop: "22px" }}>
            <h3>Install on iPhone / iPad</h3>

            <p style={{ color: "#555", lineHeight: 1.8 }}>
              1. Open PEOPRISM in Safari.
              <br />
              2. Tap the Share button.
              <br />
              3. Select Add to Home Screen.
              <br />
              4. Tap Add.
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                background: "#E9F7F5",
                padding: "12px",
                borderRadius: "10px",
              }}
            >
              <Share size={23} />
              <span>Share → Add to Home Screen</span>
            </div>
          </div>
        ) : isSamsung ? (
          <div style={{ marginTop: "22px" }}>
            <h3>Install on Samsung Internet</h3>

            <p style={{ color: "#555", lineHeight: 1.8 }}>
              1. Open the browser menu.
              <br />
              2. Select Add page to.
              <br />
              3. Select Home screen.
              <br />
              4. Confirm Add.
            </p>
          </div>
        ) : isAndroid ? (
          <div style={{ marginTop: "22px" }}>
            <h3>Install on Android</h3>

            <p style={{ color: "#555", lineHeight: 1.8 }}>
              1. Open your browser menu (⋮).
              <br />
              2. Select Install app or Add to Home Screen.
              <br />
              3. Confirm installation.
            </p>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                background: "#E9F7F5",
                padding: "12px",
                borderRadius: "10px",
              }}
            >
              <MoreVertical size={23} />
              <span>Browser menu → Install App</span>
            </div>
          </div>
        ) : (
          <div style={{ marginTop: "22px" }}>
            <h3>Install PEOPRISM</h3>

            <p style={{ color: "#555", lineHeight: 1.8 }}>
              Open your browser menu and select
              Install App or Add to Home Screen.
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          style={{
            width: "100%",
            marginTop: "22px",
            padding: "13px",
            background: "#075E63",
            color: "#ffffff",
            border: "none",
            borderRadius: "10px",
            fontWeight: "600",
            cursor: "pointer",
          }}
        >
          Got it
        </button>
      </div>
    </div>
  );
}

function Sidebar({ profileName }) {
  const navigate = useNavigate();

  const { logout, isGuest, guestView, user } = useAuth();

  const [menuOpen, setMenuOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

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

  // PWA INSTALL DETECTION
  useEffect(() => {
    const checkInstalled = () => {
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        window.matchMedia("(display-mode: fullscreen)").matches ||
        window.navigator.standalone === true;

      setIsInstalled(standalone);
    };

    checkInstalled();

    const handleBeforeInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
      setShowInstallGuide(false);
    };

    window.addEventListener(
      "beforeinstallprompt",
      handleBeforeInstallPrompt
    );

    window.addEventListener("appinstalled", handleAppInstalled);

    const mediaQuery = window.matchMedia(
      "(display-mode: standalone)"
    );

    mediaQuery.addEventListener?.("change", checkInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );

      window.removeEventListener(
        "appinstalled",
        handleAppInstalled
      );

      mediaQuery.removeEventListener?.("change", checkInstalled);
    };
  }, []);

  // MOBILE BODY SCROLL LOCK
  useEffect(() => {
    if (menuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  // INSTALL APP
  const handleInstall = async () => {
    if (isInstalled) return;

    // Native browser installation prompt
    if (installPrompt) {
      try {
        await installPrompt.prompt();

        const result = await installPrompt.userChoice;

        if (result.outcome === "accepted") {
          setIsInstalled(true);
          setInstallPrompt(null);
          setMenuOpen(false);
        } else {
          console.log("PEOPRISM installation dismissed.");
        }
      } catch (error) {
        console.error("PEOPRISM installation error:", error);
        setShowInstallGuide(true);
      }

      return;
    }

    // Fallback for browsers without native prompt
    setShowInstallGuide(true);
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
    { name: "Reports", icon: ChartNoAxesCombined, path: "/reports" },
    { name: "Announcements", icon: Megaphone, path: "/announcements" },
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
    { name: "Reports", icon: ChartNoAxesCombined, path: "/reports" },
    { name: "Announcements", icon: Megaphone, path: "/announcements" },
  ];

  // EMPLOYEE NAVIGATION
  const employeeMenu = [
    { name: "My Dashboard", icon: LayoutDashboard, path: "/" },
    { name: "My Details", icon: UserCircle, path: "/employees" },
    { name: "My Attendance", icon: CalendarCheck, path: "/attendance" },
    { name: "My Leaves", icon: CalendarDays, path: "/leaves" },
    { name: "My Performance", icon: TrendingUp, path: "/performance" },
    { name: "My Payroll", icon: Wallet, path: "/my-payroll" },
    { name: "Announcements", icon: Megaphone, path: "/announcements" },
  ];

  // GUEST MANAGEMENT NAVIGATION
  const guestManagementMenu = [
    { name: "Dashboard", icon: LayoutDashboard, path: "/" },
    { name: "Employees", icon: Users, path: "/employees" },
    { name: "Departments", icon: Building2, path: "/departments" },
    { name: "Attendance", icon: CalendarCheck, path: "/attendance" },
    { name: "Leave Management", icon: CalendarDays, path: "/leaves" },
    { name: "Performance", icon: TrendingUp, path: "/performance" },
    { name: "Reports", icon: ChartNoAxesCombined, path: "/reports" },
    { name: "Announcements", icon: Megaphone, path: "/announcements" },
  ];

  // SELECT MENU
  const menuItems = isGuest
    ? isGuestEmployee
      ? employeeMenu.filter((item) => item.path !== "/my-payroll")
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
          onClick={() => setMenuOpen((previous) => !previous)}
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
        >
          {menuOpen ? <X size={25} /> : <Menu size={25} />}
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
        className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}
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
            <button
              type="button"
              className="sidebar-install-button"
              onClick={handleInstall}
            >
              <Download size={18} />
              <span>Install App</span>
            </button>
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

      {/* INSTALL GUIDE */}
      {showInstallGuide && (
        <InstallGuide
          onClose={() => setShowInstallGuide(false)}
        />
      )}
    </>
  );
}

export default Sidebar;
