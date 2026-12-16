import { useState } from "react";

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
} from "lucide-react";

import { NavLink } from "react-router-dom";

function Sidebar({ profileName, profileRole }) {
  const [menuOpen, setMenuOpen] = useState(false);

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard, path: "/" },
    { name: "Employees", icon: Users, path: "/employees" },
    { name: "Departments", icon: Building2, path: "/departments" },
    { name: "Attendance", icon: CalendarCheck, path: "/attendance" },
    { name: "Leave Management", icon: CalendarDays, path: "/leaves" },
    { name: "Performance", icon: TrendingUp, path: "/performance" },
    { name: "Reports", icon: ChartNoAxesCombined, path: "/reports" },
  ];

  const closeMenu = () => setMenuOpen(false);

  return (
    <>
      {/* MOBILE HEADER */}

      <header className="mobile-header">
        <div className="mobile-brand">
          <div className="brand-logo">P</div>
          <h2>PEOPRISM</h2>
        </div>

        <button
          className="hamburger-btn"
          onClick={() => setMenuOpen(!menuOpen)}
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
        />
      )}

      {/* SIDEBAR */}

      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-logo">P</div>

          <div>
            <h2>PEOPRISM</h2>
            <span>People First. Progress Always.</span>
          </div>
        </div>

        <div className="sidebar-section">
          <p className="sidebar-label">WORKSPACE</p>

          <nav className="sidebar-menu">
            {menuItems.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.name}
                  to={item.path}
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    isActive ? "sidebar-link active" : "sidebar-link"
                  }
                >
                  <Icon size={19} strokeWidth={1.8} />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-bottom">
          <NavLink
            to="/settings"
            onClick={closeMenu}
            className="sidebar-link"
          >
            <Settings size={19} />
            <span>Settings</span>
          </NavLink>

          <NavLink
            to="/help"
            onClick={closeMenu}
            className="sidebar-link"
          >
            <CircleHelp size={19} />
            <span>Help & Support</span>
          </NavLink>

          <div className="sidebar-profile">
            <div className="profile-avatar">
              <UserRound size={20} />
            </div>

            <div className="profile-info">
              <h4>{profileName || "Admin User"}</h4>
             <span>{profileRole || "Administrator"}</span>
            </div>

            <LogOut size={18} className="logout-icon" />
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;