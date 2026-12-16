import { Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";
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
import { useState } from "react";

function Placeholder({ title }) {
  return (
    <div className="placeholder-page">
      <h1>{title}</h1>
      <p>This section is coming soon.</p>
    </div>
  );
}

function App() {
  const [adminProfile, setAdminProfile] = useState({
    name: "Admin User",
    email: "admin@peoprism.com",
    role: "Administrator",
    phone: "+91 9876543210",
  });

  return (
    <div className="app-layout">
      <Sidebar
            profileName={adminProfile.name}
            profileRole={adminProfile.role}
        />

      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard profileName={adminProfile.name} />}/>
          <Route path="/employees" element={<Employees />} />
          <Route path="/departments" element={<Departments />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/leaves" element={<Leaves />} />
          <Route path="/performance" element={<Performance />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<Settings profile={adminProfile}setProfile={setAdminProfile} />}/>
          <Route path="/help" element={<Help />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;