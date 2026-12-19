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
  const {
    user,
    isGuest,
    isAdmin,
    updateAccountProfile,
  } = useAuth();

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

  // --------------------------------------------------
  // PROFILE INFORMATION
  // --------------------------------------------------

  const [profileForm, setProfileForm] = useState({
    name: user?.name || profile?.name || "",
    email: user?.email || profile?.email || "",
    phone: user?.phone || profile?.phone || "",
  });

  useEffect(() => {
    setProfileForm({
      name: isGuest
        ? profile?.name || "Guest User"
        : user?.name || profile?.name || "",

      email: isGuest
        ? profile?.email || ""
        : user?.email || profile?.email || "",

      phone: isGuest
        ? profile?.phone || ""
        : user?.phone || profile?.phone || "",
    });
  }, [
    user?.id,
    user?.name,
    user?.email,
    user?.phone,
    profile?.name,
    profile?.email,
    profile?.phone,
    isGuest,
  ]);

  const displayedProfile = {
    name: profileForm.name || (isGuest ? "Guest User" : "User"),

    email: profileForm.email,

    role: isGuest
      ? profile?.role || "Guest"
      : user?.role || "Employee",

    department: isGuest
      ? profile?.department || "—"
      : user?.department || "—",

    phone: profileForm.phone,
  };

  // --------------------------------------------------
  // LOAD ATTENDANCE POLICY
  // --------------------------------------------------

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

  // --------------------------------------------------
  // LOAD NOTIFICATION PREFERENCES
  // --------------------------------------------------

  const fetchNotificationPreferences = useCallback(async () => {
    if (isGuest || !token) return;

    try {
      const response = await fetch(
        `${API_BASE}/settings/notifications`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load notification preferences."
        );
      }

      setNotifications({
        email: data.preferences.email,
        attendance: data.preferences.attendance,
        leaves: data.preferences.leaves,
        performance: data.preferences.performance,
      });

    } catch (error) {
      console.error("Notification preferences error:", error);
    }
  }, [isGuest, token]);

  useEffect(() => {
    if (activeTab === "notifications") {
      fetchNotificationPreferences();
    }
  }, [activeTab, fetchNotificationPreferences]);

  // --------------------------------------------------
  // RESET MESSAGES WHEN CHANGING TABS
  // --------------------------------------------------

  useEffect(() => {
    setMessage("");
    setGuestNotice(false);
  }, [activeTab]);

  // --------------------------------------------------
  // GUEST RESTRICTION
  // --------------------------------------------------

  const showGuestRestriction = () => {
    setGuestNotice(true);
    setMessage("");
  };

  const handleFieldClick = () => {
    if (isGuest) {
      showGuestRestriction();
    }
  };

  // --------------------------------------------------
  // PROFILE UPDATE
  // --------------------------------------------------

  const updateProfile = (e) => {
    if (isGuest) {
      showGuestRestriction();
      return;
    }

    const { name, value } = e.target;

    setProfileForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // --------------------------------------------------
  // SAVE NOTIFICATION PREFERENCES
  // --------------------------------------------------

  const saveNotificationPreferences = async () => {
    if (!token) {
      setMessage("Session expired. Please login again.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(
        `${API_BASE}/settings/notifications`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(notifications),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save notification preferences."
        );
      }

      setNotifications(data.preferences);

      setMessage("Notification preferences saved successfully!");

    } catch (error) {
      setMessage(error.message);

    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // COMPANY UPDATE
  // --------------------------------------------------

  const updateCompany = (e) => {
    if (isGuest || !isAdmin) {
      if (isGuest) {
        showGuestRestriction();
      } else {
        setMessage("Only Admin can edit company information.");
      }

      return;
    }

    const { name, value } = e.target;

    setCompany((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // --------------------------------------------------
  // NOTIFICATION UPDATE
  // --------------------------------------------------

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

  // --------------------------------------------------
  // SAVE ATTENDANCE POLICY
  // --------------------------------------------------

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
        officeStartTime: data.settings.officeStartTime,
        gracePeriodMinutes: data.settings.gracePeriodMinutes,
      });

      setMessage("Attendance policy saved successfully!");

    } catch (error) {
      setMessage(error.message);

    } finally {
      setSaving(false);
    }
  };
    // --------------------------------------------------
  // MAIN SAVE HANDLER
  // --------------------------------------------------

  const handleSave = async (e) => {
    e.preventDefault();

    if (isGuest) {
      showGuestRestriction();
      return;
    }

    setMessage("");

    // ATTENDANCE POLICY
    if (activeTab === "attendance-policy") {
      await saveAttendancePolicy();
      return;
    }

    // SECURITY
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
        setMessage(
          "New password must contain at least 8 characters."
        );
        return;
      }

      if (
        security.newPassword !== security.confirmPassword
      ) {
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

    // PROFILE UPDATE
    if (activeTab === "profile") {
      const normalizedName = profileForm.name.trim();

      const normalizedEmail =
        profileForm.email.trim().toLowerCase();

      const normalizedPhone = profileForm.phone.trim();

      if (
        normalizedName.length < 2 ||
        normalizedName.length > 100
      ) {
        setMessage("Name must contain 2–100 characters.");
        return;
      }

      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (
        normalizedEmail.length > 254 ||
        !emailPattern.test(normalizedEmail)
      ) {
        setMessage("Please enter a valid email address.");
        return;
      }

      if (normalizedPhone.length > 20) {
        setMessage(
          "Phone number must contain a maximum of 20 characters."
        );
        return;
      }

      try {
        setSaving(true);

        const updatedUser = await updateAccountProfile({
          name: normalizedName,
          email: normalizedEmail,
          phone: normalizedPhone,
        });

        setProfileForm({
          name: updatedUser.name || "",
          email: updatedUser.email || "",
          phone: updatedUser.phone || "",
        });

        if (typeof setProfile === "function") {
          setProfile((prev) => ({
            ...prev,
            name: updatedUser.name || "",
            email: updatedUser.email || "",
            phone: updatedUser.phone || "",
            role: updatedUser.role || "",
            department: updatedUser.department || "",
          }));
        }

        setMessage("Profile updated successfully!");

      } catch (error) {
        setMessage(
          error.message || "Unable to update profile."
        );

      } finally {
        setSaving(false);
      }

      return;
    }

    // COMPANY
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

    // NOTIFICATIONS
    if (activeTab === "notifications") {
      await saveNotificationPreferences();
      return;
    }
  };

  // --------------------------------------------------
  // SETTINGS TABS
  // --------------------------------------------------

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

  // --------------------------------------------------
  // BUTTON STYLE
  // --------------------------------------------------

  const saveButtonStyle = {
    background: "#075E63",
    color: "#FFFFFF",
    border: "none",
    borderRadius: "10px",
    cursor: "pointer",
  };

  // --------------------------------------------------
  // TIME FORMAT FOR LATE RULE
  // --------------------------------------------------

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

  // --------------------------------------------------
  // PAGE JSX
  // --------------------------------------------------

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

              {/* PROFILE AVATAR */}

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

              {/* PROFILE FORM */}

              <div className="settings-form-grid">

                <label>
                  Full Name

                  <input
                    type="text"
                    name="name"
                    value={profileForm.name}
                    onChange={updateProfile}
                    onClick={handleFieldClick}
                    placeholder="Enter your full name"
                    readOnly={isGuest}
                    minLength={2}
                    maxLength={100}
                  />
                </label>

                <label>
                  Email Address

                  <input
                    type="email"
                    name="email"
                    value={displayedProfile.email}
                    onChange={updateProfile}
                    onClick={handleFieldClick}
                    placeholder="Enter your email address"
                    readOnly={isGuest}
                    required={!isGuest}
                    maxLength={254}
                  />
                </label>

                <label>
                  Role

                  <input
                    name="role"
                    value={displayedProfile.role}
                    readOnly
                    disabled
                  />
                </label>

                <label>
                  Department

                  <input
                    name="department"
                    value={displayedProfile.department}
                    readOnly
                    disabled
                  />
                </label>

                <label>
                  Phone Number

                  <input
                    name="phone"
                    type="tel"
                    value={displayedProfile.phone}
                    onChange={updateProfile}
                    onClick={handleFieldClick}
                    placeholder="Enter phone number"
                    readOnly={isGuest}
                    maxLength={20}
                  />
                </label>

              </div>

              <button
                className="settings-save-btn"
                type="submit"
                style={{
                  ...saveButtonStyle,
                  opacity: saving || isGuest ? 0.6 : 1,
                  cursor: saving || isGuest
                    ? "not-allowed"
                    : "pointer",
                }}
                disabled={isGuest || saving}
              >
                <Save size={16} />

                {saving ? "Saving..." : "Save Changes"}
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
            <section className="settings-card">
              <div className="settings-card-header">
                <div>
                  <h2>Notification Preferences</h2>
                  <p>
                    Choose which notifications you want to receive.
                  </p>
                </div>

                <Bell size={22} />
              </div>

              <div className="settings-options">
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
                      "Get notified about attendance activities.",
                  },
                  {
                    key: "leaves",
                    title: "Leave Notifications",
                    description:
                      "Receive updates about leave requests.",
                  },
                  {
                    key: "performance",
                    title: "Performance Updates",
                    description:
                      "Get notified about performance reviews.",
                  },
                ].map((item) => (
                  <div
                    className="settings-option"
                    key={item.key}
                  >
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                    </div>

                    <label className="settings-toggle">
                      <input
                        type="checkbox"
                        checked={Boolean(
                          notifications[item.key]
                        )}
                        onChange={() =>
                          toggleNotification(item.key)
                        }
                        disabled={isGuest}
                      />

                      <span className="settings-toggle-slider" />
                    </label>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="settings-save-btn"
                onClick={handleSave}
                disabled={isGuest || saving}
              >
                <Save size={17} />

                {saving
                  ? "Saving..."
                  : "Save Preferences"}
              </button>
            </section>
          )}

          {/* SECURITY TAB */}

          {activeTab === "security" && (
            <section className="settings-card">
              <div className="settings-card-header">
                <div>
                  <h2>Security Settings</h2>
                  <p>
                    Manage your account security settings.
                  </p>
                </div>

                <ShieldCheck size={22} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSave(e);
                }}
              >
                <div className="settings-form-grid">

                  <div className="settings-field full-width">
                    <label>Current Password</label>

                    <input
                      type="password"
                      value={security.currentPassword}
                      onChange={(e) =>
                        setSecurity((prev) => ({
                          ...prev,
                          currentPassword: e.target.value,
                        }))
                      }
                      placeholder="Enter current password"
                      readOnly={isGuest}
                      required={!isGuest}
                    />
                  </div>

                  <div className="settings-field">
                    <label>New Password</label>

                    <input
                      type="password"
                      value={security.newPassword}
                      onChange={(e) =>
                        setSecurity((prev) => ({
                          ...prev,
                          newPassword: e.target.value,
                        }))
                      }
                      placeholder="Enter new password"
                      readOnly={isGuest}
                      required={!isGuest}
                    />
                  </div>

                  <div className="settings-field">
                    <label>Confirm New Password</label>

                    <input
                      type="password"
                      value={security.confirmPassword}
                      onChange={(e) =>
                        setSecurity((prev) => ({
                          ...prev,
                          confirmPassword: e.target.value,
                        }))
                      }
                      placeholder="Confirm new password"
                      readOnly={isGuest}
                      required={!isGuest}
                    />
                  </div>

                </div>

                <button
                  type="submit"
                  className="settings-save-btn"
                  disabled={isGuest || saving}
                >
                  <ShieldCheck size={17} />
                  Update Password
                </button>
              </form>
            </section>
          )}
                    {/* ATTENDANCE POLICY — ADMIN ONLY */}

          {activeTab === "attendance-policy" && isAdmin && (
            <section className="settings-card">
              <div className="settings-card-header">
                <div>
                  <h2>Attendance Policy</h2>

                  <p>
                    Configure office timing and attendance grace period.
                  </p>
                </div>

                <Clock size={22} />
              </div>

              {policyLoading ? (
                <p className="settings-info-text">
                  Loading attendance policy...
                </p>
              ) : (
                <>
                  <div className="settings-form-grid">

                    <div className="settings-field">
                      <label>Office Start Time</label>

                      <input
                        type="time"
                        value={attendancePolicy.officeStartTime}
                        onChange={(e) =>
                          setAttendancePolicy((prev) => ({
                            ...prev,
                            officeStartTime: e.target.value,
                          }))
                        }
                      />
                    </div>

                    <div className="settings-field">
                      <label>Grace Period (Minutes)</label>

                      <input
                        type="number"
                        min="0"
                        max="180"
                        value={attendancePolicy.gracePeriodMinutes}
                        onChange={(e) =>
                          setAttendancePolicy((prev) => ({
                            ...prev,
                            gracePeriodMinutes: e.target.value,
                          }))
                        }
                      />
                    </div>

                  </div>

                  <div className="settings-policy-info">
                    <Info size={18} />

                    <div>
                      <h3>Late Arrival Rule</h3>

                      <p>
                        Employees checking in after {getLateTime()} will be
                        marked late.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="settings-save-btn"
                    onClick={saveAttendancePolicy}
                    disabled={saving || policyLoading}
                  >
                    <Save size={17} />

                    {saving
                      ? "Saving..."
                      : "Save Attendance Policy"}
                  </button>
                </>
              )}
            </section>
          )}

        </div>
      </div>
    </div>
  );
}

export default Settings;