import { useState, useEffect, useCallback } from "react";

import {
  User,
  Building2,
  Bell,
  ShieldCheck,
  Save,
  Camera,
  Info,
  X,
  Clock,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

function Settings({ profile, setProfile }) {
  const { user, isGuest, isAdmin } = useAuth();

  const [activeTab, setActiveTab] = useState("profile");
  const [message, setMessage] = useState("");
  const [guestNotice, setGuestNotice] = useState(false);
  const [policyLoading, setPolicyLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [attendancePolicy, setAttendancePolicy] = useState({
    officeStartTime: "09:00",
    gracePeriodMinutes: 10,
  });

  const [company, setCompany] = useState({
    name: "PEOPRISM Technologies",
    email: "contact@peoprism.com",
    phone: "+91 9876543210",
    address: "Hyderabad, Telangana, India",
  });

  const [notifications, setNotifications] = useState({
    email: true,
    attendance: true,
    leaves: true,
    performance: false,
  });

  const [security, setSecurity] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const token = localStorage.getItem("peoprism_token");

  // PROFILE INFORMATION

  const displayedProfile = {
    name: isGuest
      ? profile?.name || "Guest User"
      : user?.name || profile?.name || "User",

    email: isGuest
      ? profile?.email || ""
      : user?.email || profile?.email || "",

    role: isGuest
      ? profile?.role || "Guest"
      : user?.role || profile?.role || "Employee",

    phone: profile?.phone || "",
  };

  // LOAD ATTENDANCE POLICY

  const fetchAttendancePolicy = useCallback(async () => {
    if (isGuest || !isAdmin) return;

    if (!token) {
      setMessage("Session expired. Please login again.");
      return;
    }

    try {
      setPolicyLoading(true);
      setMessage("");

      const response = await fetch(
        `${API_BASE}/settings/attendance`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load attendance policy."
        );
      }

      setAttendancePolicy({
        officeStartTime: data.officeStartTime || "09:00",
        gracePeriodMinutes: data.gracePeriodMinutes ?? 10,
      });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setPolicyLoading(false);
    }
  }, [isGuest, isAdmin, token]);

  useEffect(() => {
    if (activeTab === "attendance-policy") {
      fetchAttendancePolicy();
    }
  }, [activeTab, fetchAttendancePolicy]);

  // RESET NOTIFICATIONS WHEN CHANGING TABS

  useEffect(() => {
    setMessage("");
    setGuestNotice(false);
  }, [activeTab]);

  // GUEST RESTRICTION

  const showGuestRestriction = () => {
    setGuestNotice(true);
    setMessage("");
  };

  const handleFieldClick = () => {
    if (isGuest) {
      showGuestRestriction();
    }
  };

  // PROFILE UPDATE

  const updateProfile = (e) => {
    if (isGuest) {
      showGuestRestriction();
      return;
    }

    const { name, value } = e.target;

    setProfile((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // COMPANY UPDATE

  const updateCompany = (e) => {
    if (isGuest || !isAdmin) {
      if (isGuest) showGuestRestriction();
      else setMessage("Only Admin can edit company information.");

      return;
    }

    const { name, value } = e.target;

    setCompany((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // NOTIFICATION UPDATE

  const toggleNotification = (key) => {
    if (isGuest) {
      showGuestRestriction();
      return;
    }

    setNotifications((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // SAVE ATTENDANCE POLICY

  const saveAttendancePolicy = async () => {
    if (!isAdmin || isGuest) {
      setMessage("Only Admin can change attendance policy.");
      return;
    }

    if (!token) {
      setMessage("Session expired. Please login again.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(
        `${API_BASE}/settings/attendance`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            officeStartTime: attendancePolicy.officeStartTime,
            gracePeriodMinutes: Number(
              attendancePolicy.gracePeriodMinutes
            ),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save attendance policy."
        );
      }

      setAttendancePolicy({
        officeStartTime:
          data.settings.officeStartTime,

        gracePeriodMinutes:
          data.settings.gracePeriodMinutes,
      });

      setMessage("Attendance policy saved successfully!");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  // MAIN SAVE HANDLER

  const handleSave = async (e) => {
    e.preventDefault();

    if (isGuest) {
      showGuestRestriction();
      return;
    }

    setMessage("");

    if (activeTab === "attendance-policy") {
      await saveAttendancePolicy();
      return;
    }

    if (activeTab === "security") {
      if (
        !security.currentPassword ||
        !security.newPassword ||
        !security.confirmPassword
      ) {
        setMessage("Please fill all password fields.");
        return;
      }

      if (security.newPassword.length < 8) {
        setMessage("New password must contain at least 8 characters.");
        return;
      }

      if (security.newPassword !== security.confirmPassword) {
        setMessage(
          "New password and confirm password do not match."
        );
        return;
      }

      setMessage(
        "Password update is not available yet. Backend integration is pending."
      );

      return;
    }

    if (activeTab === "profile") {
      setMessage(
        "Profile changes updated for this session. Permanent account profile saving is not available yet."
      );

      return;
    }

    if (activeTab === "company") {
      if (!isAdmin) {
        setMessage("Only Admin can edit company information.");
        return;
      }

      setMessage(
        "Company information updated for this session."
      );

      return;
    }

    if (activeTab === "notifications") {
      setMessage(
        "Notification preferences updated for this session."
      );
    }
  };

  // SETTINGS TABS

  const tabs = [
    {
      id: "profile",
      label: "My Profile",
      icon: User,
    },

    ...(isAdmin
      ? [
          {
            id: "company",
            label: "Company Information",
            icon: Building2,
          },
        ]
      : []),

    {
      id: "notifications",
      label: "Notifications",
      icon: Bell,
    },

    {
      id: "security",
      label: "Security",
      icon: ShieldCheck,
    },

    ...(isAdmin
      ? [
          {
            id: "attendance-policy",
            label: "Attendance Policy",
            icon: Clock,
          },
        ]
      : []),
  ];

  // BUTTON STYLE

  const saveButtonStyle = {
    background: "#075E63",
    color: "#FFFFFF",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
  };

  // TIME FORMAT FOR LATE RULE

  const getLateTime = () => {
    const [hours, minutes] =
      attendancePolicy.officeStartTime
        .split(":")
        .map(Number);

    const total =
      hours * 60 +
      minutes +
      Number(attendancePolicy.gracePeriodMinutes || 0);

    const h = Math.floor(total / 60) % 24;
    const m = total % 60;

    return new Date(2000, 0, 1, h, m).toLocaleTimeString(
      "en-US",
      {
        hour: "2-digit",
        minute: "2-digit",
      }
    );
  };

  return (
    <div className="settings-page">

      {/* GUEST BANNER */}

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
              You are exploring PEOPRISM in read-only demo mode.
              Settings changes are available for registered users only.
            </p>
          </div>
        </div>
      )}

      {/* PAGE HEADER */}

      <div className="settings-header">
        <div>
          <div className="settings-breadcrumb">
            WORKSPACE / SETTINGS
          </div>

          <h1>Settings</h1>

          <p>
            Manage your account, company and application preferences.
          </p>
        </div>
      </div>

      {/* SETTINGS LAYOUT */}

      <div className="settings-layout">

        {/* SIDEBAR */}

        <div className="settings-sidebar">
          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                type="button"
                className={`settings-tab ${
                  activeTab === tab.id ? "active" : ""
                }`}
                onClick={() => setActiveTab(tab.id)}
              >
                <Icon size={18} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* CONTENT */}

        <div className="settings-content">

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
                Create an account to manage your settings.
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

          {/* GENERAL MESSAGE */}

          {message && (
            <div
              className="settings-message"
              role="status"
            >
              {message}
            </div>
          )}

          {/* PROFILE TAB */}

          {activeTab === "profile" && (
            <form onSubmit={handleSave}>
              <div className="settings-section-heading">
                <h2>My Profile</h2>

                <p>
                  Manage your personal account information.
                </p>
              </div>

              <div className="settings-avatar-section">
                <div className="settings-avatar">
                  {displayedProfile.name
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <div>
                  <strong>Profile Photo</strong>
                  <p>Account profile avatar</p>
                </div>

                <Camera size={18} />
              </div>

              <div className="settings-form-grid">
                <label>
                  Full Name

                  <input
                    name="name"
                    value={displayedProfile.name}
                    readOnly
                  />
                </label>

                <label>
                  Email Address

                  <input
                    type="email"
                    name="email"
                    value={displayedProfile.email}
                    readOnly
                  />
                </label>

                <label>
                  Role

                  <input
                    name="role"
                    value={displayedProfile.role}
                    readOnly
                  />
                </label>

                <label>
                  Phone Number

                  <input
                    name="phone"
                    value={displayedProfile.phone}
                    onChange={updateProfile}
                    onClick={handleFieldClick}
                    placeholder="Enter phone number"
                    readOnly={isGuest}
                  />
                </label>
              </div>

              <button
                className="settings-save-btn"
                type="submit"
                style={saveButtonStyle}
                disabled={isGuest}
              >
                <Save size={16} />
                Save Changes
              </button>
            </form>
          )}

          {/* COMPANY TAB — ADMIN ONLY */}

          {activeTab === "company" && isAdmin && (
            <form onSubmit={handleSave}>
              <div className="settings-section-heading">
                <h2>Company Information</h2>

                <p>
                  Manage your organization details.
                </p>
              </div>

              <div className="settings-form-grid">
                <label>
                  Company Name

                  <input
                    name="name"
                    value={company.name}
                    onChange={updateCompany}
                    required
                  />
                </label>

                <label>
                  Company Email

                  <input
                    type="email"
                    name="email"
                    value={company.email}
                    onChange={updateCompany}
                    required
                  />
                </label>

                <label>
                  Contact Number

                  <input
                    name="phone"
                    value={company.phone}
                    onChange={updateCompany}
                  />
                </label>

                <label>
                  Company Address

                  <input
                    name="address"
                    value={company.address}
                    onChange={updateCompany}
                  />
                </label>
              </div>

              <button
                className="settings-save-btn"
                type="submit"
                style={saveButtonStyle}
              >
                <Save size={16} />
                Save Changes
              </button>
            </form>
          )}

          {/* NOTIFICATIONS TAB */}

          {activeTab === "notifications" && (
            <div>
              <div className="settings-section-heading">
                <h2>Notification Preferences</h2>

                <p>
                  Choose which notifications you want to receive.
                </p>
              </div>

              {[
                {
                  key: "email",
                  title: "Email Notifications",
                  description:
                    "Receive important updates through email.",
                },
                {
                  key: "attendance",
                  title: "Attendance Updates",
                  description:
                    "Get notified about employee attendance.",
                },
                {
                  key: "leaves",
                  title: "Leave Requests",
                  description:
                    "Receive updates about leave applications.",
                },
                {
                  key: "performance",
                  title: "Performance Updates",
                  description:
                    "Receive employee performance updates.",
                },
              ].map((item) => (
                <div
                  className="settings-notification-item"
                  key={item.key}
                >
                  <div>
                    <strong>{item.title}</strong>

                    <p>{item.description}</p>
                  </div>

                  <button
                    type="button"
                    className={`settings-toggle ${
                      notifications[item.key] ? "enabled" : ""
                    }`}
                    onClick={() =>
                      toggleNotification(item.key)
                    }
                    aria-label={`Toggle ${item.title}`}
                    aria-pressed={notifications[item.key]}
                  >
                    <span />
                  </button>
                </div>
              ))}

              <button
                className="settings-save-btn"
                type="button"
                onClick={handleSave}
                style={saveButtonStyle}
                disabled={isGuest}
              >
                <Save size={16} />
                Save Preferences
              </button>
            </div>
          )}

          {/* SECURITY TAB */}

          {activeTab === "security" && (
            <form onSubmit={handleSave}>
              <div className="settings-section-heading">
                <h2>Security Settings</h2>

                <p>
                  Manage your account password.
                </p>
              </div>

              <div className="settings-security-form">
                <label>
                  Current Password

                  <input
                    type="password"
                    value={security.currentPassword}
                    onChange={(e) =>
                      setSecurity((prev) => ({
                        ...prev,
                        currentPassword: e.target.value,
                      }))
                    }
                    onClick={handleFieldClick}
                    readOnly={isGuest}
                    required={!isGuest}
                  />
                </label>

                <label>
                  New Password

                  <input
                    type="password"
                    value={security.newPassword}
                    onChange={(e) =>
                      setSecurity((prev) => ({
                        ...prev,
                        newPassword: e.target.value,
                      }))
                    }
                    onClick={handleFieldClick}
                    minLength={8}
                    readOnly={isGuest}
                    required={!isGuest}
                  />
                </label>

                <label>
                  Confirm New Password

                  <input
                    type="password"
                    value={security.confirmPassword}
                    onChange={(e) =>
                      setSecurity((prev) => ({
                        ...prev,
                        confirmPassword: e.target.value,
                      }))
                    }
                    onClick={handleFieldClick}
                    readOnly={isGuest}
                    required={!isGuest}
                  />
                </label>
              </div>

              <button
                className="settings-save-btn"
                type="submit"
                style={saveButtonStyle}
                disabled={isGuest}
              >
                <ShieldCheck size={16} />
                Update Password
              </button>
            </form>
          )}

          {/* ATTENDANCE POLICY — ADMIN ONLY */}

          {activeTab === "attendance-policy" && isAdmin && (
            <form onSubmit={handleSave}>
              <div className="settings-section-heading">
                <h2>Attendance Policy</h2>

                <p>
                  Set the official office start time and employee
                  grace period.
                </p>
              </div>

              {policyLoading ? (
                <p>Loading attendance settings...</p>
              ) : (
                <>
                  <div className="settings-form-grid">
                    <label>
                      Office Start Time

                      <input
                        type="time"
                        value={attendancePolicy.officeStartTime}
                        onChange={(e) =>
                          setAttendancePolicy((prev) => ({
                            ...prev,
                            officeStartTime: e.target.value,
                          }))
                        }
                        required
                      />
                    </label>

                    <label>
                      Grace Period (Minutes)

                      <input
                        type="number"
                        min="0"
                        max="180"
                        value={
                          attendancePolicy.gracePeriodMinutes
                        }
                        onChange={(e) =>
                          setAttendancePolicy((prev) => ({
                            ...prev,
                            gracePeriodMinutes:
                              e.target.value === ""
                                ? ""
                                : Number(e.target.value),
                          }))
                        }
                        required
                      />
                    </label>
                  </div>

                  <div
                    style={{
                      marginTop: "20px",
                      padding: "16px",
                      borderRadius: "12px",
                      background: "#DDF2EF",
                      border: "1px solid #B8E3DC",
                      color: "#075E63",
                    }}
                  >
                    <strong>Late Arrival Rule</strong>

                    <p
                      style={{
                        margin: "8px 0 0",
                        fontSize: "13px",
                      }}
                    >
                      Employees checking in after{" "}
                      <strong>{getLateTime()}</strong>{" "}
                      will be marked Late.
                    </p>
                  </div>

                  <button
                    className="settings-save-btn"
                    type="submit"
                    style={saveButtonStyle}
                    disabled={saving || policyLoading}
                  >
                    <Save size={16} />

                    {saving
                      ? "Saving..."
                      : "Save Attendance Policy"}
                  </button>
                </>
              )}
            </form>
          )}

        </div>
      </div>
    </div>
  );
}

export default Settings;