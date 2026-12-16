import { useState } from "react";
import {
  User,
  Building2,
  Bell,
  ShieldCheck,
  Save,
  Camera,
} from "lucide-react";

function Settings({ profile, setProfile }) {
  const [activeTab, setActiveTab] = useState("profile");

  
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

  const [message, setMessage] = useState("");

  const updateProfile = (e) => {
  const { name, value } = e.target;

  setProfile((prev) => ({
    ...prev,
    [name]: value,
  }));
};

  const updateCompany = (e) => {
    setCompany({ ...company, [e.target.name]: e.target.value });
  };

  const toggleNotification = (key) => {
    setNotifications({
      ...notifications,
      [key]: !notifications[key],
    });
  };

  const handleSave = (e) => {
    e.preventDefault();

    if (
      activeTab === "security" &&
      security.newPassword !== security.confirmPassword
    ) {
      setMessage("New password and confirm password do not match.");
      return;
    }

    if (activeTab === "security" && security.newPassword.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    setMessage("Settings saved successfully!");
  };

  const tabs = [
    { id: "profile", label: "Admin Profile", icon: User },
    { id: "company", label: "Company Information", icon: Building2 },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "security", label: "Security", icon: ShieldCheck },
  ];

  return (
    <div className="settings-page">
      <div className="settings-header">
        <div>
          <div className="settings-breadcrumb">WORKSPACE / SETTINGS</div>
          <h1>Settings</h1>
          <p>Manage your account, company and application preferences.</p>
        </div>
      </div>

      <div className="settings-layout">
        <div className="settings-sidebar">
          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                className={`settings-tab ${
                  activeTab === tab.id ? "active" : ""
                }`}
                onClick={() => {
                  setActiveTab(tab.id);
                  setMessage("");
                }}
              >
                <Icon size={18} />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="settings-content">
          {message && (
            <div className="settings-message">{message}</div>
          )}

          {activeTab === "profile" && (
            <form onSubmit={handleSave}>
              <div className="settings-section-heading">
                <h2>Admin Profile</h2>
                <p>Manage your personal account information.</p>
              </div>

              <div className="settings-avatar-section">
                 <div className="settings-avatar">
                   {profile.name?.charAt(0).toUpperCase() || "A"}
                  </div>
                 <div>
                  <strong>Profile Photo</strong>
                  <p>Admin profile avatar</p>
                </div>
                <Camera size={18} />
              </div>

              <div className="settings-form-grid">
                <label>
                  Full Name
                  <input
                    name="name"
                    value={profile.name}
                    onChange={updateProfile}
                    required
                  />
                </label>

                <label>
                  Email Address
                  <input
                    type="email"
                    name="email"
                    value={profile.email}
                    onChange={updateProfile}
                    required
                  />
                </label>

                <label>
                  Role
                  <input
                    name="role"
                    value={profile.role}
                    onChange={updateProfile}
                    required
                  />
                </label>

                <label>
                  Phone Number
                  <input
                    name="phone"
                    value={profile.phone}
                    onChange={updateProfile}
                  />
                </label>
              </div>

              <button className="settings-save-btn" type="submit">
                <Save size={16} /> Save Changes
              </button>
            </form>
          )}

          {activeTab === "company" && (
            <form onSubmit={handleSave}>
              <div className="settings-section-heading">
                <h2>Company Information</h2>
                <p>Manage your organization details.</p>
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

              <button className="settings-save-btn" type="submit">
                <Save size={16} /> Save Changes
              </button>
            </form>
          )}

          {activeTab === "notifications" && (
            <div>
              <div className="settings-section-heading">
                <h2>Notification Preferences</h2>
                <p>Choose which notifications you want to receive.</p>
              </div>

              {[
                {
                  key: "email",
                  title: "Email Notifications",
                  description: "Receive important updates through email.",
                },
                {
                  key: "attendance",
                  title: "Attendance Updates",
                  description: "Get notified about employee attendance.",
                },
                {
                  key: "leaves",
                  title: "Leave Requests",
                  description: "Receive updates about leave applications.",
                },
                {
                  key: "performance",
                  title: "Performance Updates",
                  description: "Receive employee performance updates.",
                },
              ].map((item) => (
                <div className="settings-notification-item" key={item.key}>
                  <div>
                    <strong>{item.title}</strong>
                    <p>{item.description}</p>
                  </div>

                  <button
                    type="button"
                    className={`settings-toggle ${
                      notifications[item.key] ? "enabled" : ""
                    }`}
                    onClick={() => toggleNotification(item.key)}
                    aria-label={`Toggle ${item.title}`}
                    aria-pressed={notifications[item.key]}
                  >
                    <span />
                  </button>
                </div>
              ))}

              <button
                className="settings-save-btn"
                onClick={handleSave}
              >
                <Save size={16} /> Save Preferences
              </button>
            </div>
          )}

          {activeTab === "security" && (
            <form onSubmit={handleSave}>
              <div className="settings-section-heading">
                <h2>Security Settings</h2>
                <p>Manage your account password.</p>
              </div>

              <div className="settings-security-form">
                <label>
                  Current Password
                  <input
                    type="password"
                    value={security.currentPassword}
                    onChange={(e) =>
                      setSecurity({
                        ...security,
                        currentPassword: e.target.value,
                      })
                    }
                    required
                  />
                </label>

                <label>
                  New Password
                  <input
                    type="password"
                    value={security.newPassword}
                    onChange={(e) =>
                      setSecurity({
                        ...security,
                        newPassword: e.target.value,
                      })
                    }
                    minLength={8}
                    required
                  />
                </label>

                <label>
                  Confirm New Password
                  <input
                    type="password"
                    value={security.confirmPassword}
                    onChange={(e) =>
                      setSecurity({
                        ...security,
                        confirmPassword: e.target.value,
                      })
                    }
                    required
                  />
                </label>
              </div>

              <button className="settings-save-btn" type="submit">
                <ShieldCheck size={16} /> Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default Settings;