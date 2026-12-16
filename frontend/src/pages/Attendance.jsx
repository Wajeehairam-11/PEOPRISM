import { useEffect, useState } from "react";

import {
  CalendarDays,
  Users,
  UserCheck,
  UserX,
  Search,
  LogIn,
  LogOut,
} from "lucide-react";

const API_URL = "http://localhost:5000/api/attendance";

const initialAttendance = [
  { employeeName: "Alex Smith", role: "Software Engineer", department: "Engineering", checkIn: "09:05 AM", checkOut: "--", status: "Present" },
  { employeeName: "Emily Johnson", role: "HR Manager", department: "Human Resources", checkIn: "08:55 AM", checkOut: "--", status: "Present" },
  { employeeName: "James Wilson", role: "UI Designer", department: "Design", checkIn: "--", checkOut: "--", status: "Absent" },
  { employeeName: "Sarah Miller", role: "Marketing Executive", department: "Marketing", checkIn: "09:15 AM", checkOut: "--", status: "Present" },
  { employeeName: "Robert Brown", role: "Accountant", department: "Finance", checkIn: "--", checkOut: "--", status: "On Leave" },
];

function getToday() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getPunctuality(checkIn) {
  if (!checkIn || checkIn === "--") {
    return { label: "--", minutes: 0 };
  }

  const [time, period] = checkIn.split(" ");
  let [hours, minutes] = time.split(":").map(Number);

  if (period === "PM" && hours !== 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;

  const checkInMinutes = hours * 60 + minutes;
  const allowedTime = 9 * 60 + 10;
  const lateMinutes = checkInMinutes - allowedTime;

  if (lateMinutes > 0) {
    return {
      label: `${lateMinutes} min late`,
      minutes: lateMinutes,
    };
  }

  return { label: "On Time", minutes: 0 };
}

function calculateWorkingHours(checkIn, checkOut) {
  if (checkIn === "--" || checkOut === "--") {
    return "--";
  }

  const convertToMinutes = (time) => {
    const [clock, period] = time.split(" ");
    let [hours, minutes] = clock.split(":").map(Number);

    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;

    return hours * 60 + minutes;
  };

  let totalMinutes =
    convertToMinutes(checkOut) - convertToMinutes(checkIn);

  if (totalMinutes < 0) totalMinutes += 24 * 60;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours}h ${minutes}m`;
}

function Attendance() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const today = getToday();

  // Fetch today's attendance from MongoDB
  const fetchAttendance = async () => {
    try {
      setError("");

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Unable to fetch attendance records.");
      }

      const data = await response.json();

      let todayRecords = data.filter(
        (record) => record.date === today
      );

      // Create initial demo records if today's records don't exist
      if (todayRecords.length === 0) {
        for (const item of initialAttendance) {
          await fetch(API_URL, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              ...item,
              date: today,
            }),
          });
        }

        const updatedResponse = await fetch(API_URL);

        if (!updatedResponse.ok) {
          throw new Error("Unable to load attendance records.");
        }

        const updatedData = await updatedResponse.json();

        todayRecords = updatedData.filter(
          (record) => record.date === today
        );
      }

      setRecords(todayRecords);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  const present = records.filter(
    (item) => item.status === "Present"
  ).length;

  const absent = records.filter(
    (item) => item.status === "Absent"
  ).length;

  const onLeave = records.filter(
    (item) => item.status === "On Leave"
  ).length;

  const filteredRecords = records.filter((item) =>
    `${item.employeeName} ${item.role} ${item.department}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Check In
  const checkIn = async (id) => {
    const time = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

    try {
      const record = records.find((item) => item._id === id);

      if (!record || record.status === "On Leave") return;

      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          checkIn: time,
          status: "Present",
        }),
      });

      if (!response.ok) {
        throw new Error("Check-in failed.");
      }

      await fetchAttendance();
    } catch (err) {
      alert(err.message);
    }
  };

  // Check Out
  const checkOut = async (id) => {
    const time = new Date().toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    });

    try {
      const record = records.find((item) => item._id === id);

      if (!record || record.checkIn === "--") return;

      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          checkOut: time,
        }),
      });

      if (!response.ok) {
        throw new Error("Check-out failed.");
      }

      await fetchAttendance();
    } catch (err) {
      alert(err.message);
    }
  };

  const stats = [
    { label: "Total Employees", value: records.length, icon: Users, color: "purple" },
    { label: "Present Today", value: present, icon: UserCheck, color: "green" },
    { label: "Absent Today", value: absent, icon: UserX, color: "red" },
    { label: "On Leave", value: onLeave, icon: CalendarDays, color: "orange" },
  ];

  return (
    <div className="attendance-page">
      <div className="attendance-header">
        <div>
          <p className="attendance-breadcrumb">WORKSPACE / ATTENDANCE</p>
          <h1>Attendance Management</h1>
          <p>Track employee attendance and manage daily work hours.</p>
        </div>

        <div className="attendance-date">
          <CalendarDays size={18} />
          {new Date().toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </div>
      </div>

      <div className="attendance-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="attendance-stat-card" key={stat.label}>
              <div className={`attendance-stat-icon ${stat.color}`}>
                <Icon size={22} />
              </div>

              <div>
                <p>{stat.label}</p>
                <h2>{stat.value}</h2>
              </div>
            </div>
          );
        })}
      </div>

      <div className="attendance-overview">
        <div>
          <div className="attendance-overview-heading">
            <h2>Today's Attendance Overview</h2>
            <span>Daily Summary</span>
          </div>

          <div className="attendance-progress">
            <div className="attendance-progress-bar">
              <div
                className="attendance-progress-fill"
                style={{
                  width: `${records.length ? (present / records.length) * 100 : 0}%`,
                }}
              />
            </div>

            <div className="attendance-progress-labels">
              <span>
                {records.length
                  ? ((present / records.length) * 100).toFixed(1)
                  : 0}% Present
              </span>

              <span>{records.length} Employees</span>
            </div>
          </div>
        </div>

        <div className="attendance-legend">
          <span><i className="legend-present" /> Present</span>
          <span><i className="legend-absent" /> Absent</span>
          <span><i className="legend-leave" /> On Leave</span>
        </div>
      </div>

      <div className="attendance-table-card">
        <div className="attendance-table-header">
          <div>
            <h2>Daily Attendance</h2>
            <p>Monitor employee check-in and check-out records.</p>
          </div>

          <div className="attendance-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        <div className="attendance-table-wrapper">
          <table className="attendance-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>DEPARTMENT</th>
                <th>CHECK IN</th>
                <th>CHECK OUT</th>
                <th>STATUS</th>
                <th>PUNCTUALITY</th>
                <th>WORKING HOURS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="attendance-empty">
                    Loading attendance...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="8" className="attendance-empty">
                    {error}
                  </td>
                </tr>
              ) : (
                <>
                  {filteredRecords.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <div className="attendance-employee">
                          <div className="attendance-avatar">
                            {item.employeeName
                              .split(" ")
                              .map((word) => word[0])
                              .join("")}
                          </div>

                          <div>
                            <strong>{item.employeeName}</strong>
                            <span>{item.role}</span>
                          </div>
                        </div>
                      </td>

                      <td>{item.department}</td>

                      <td>
                        <span className="attendance-time">
                          <LogIn size={14} />
                          {item.checkIn}
                        </span>
                      </td>

                      <td>
                        <span className="attendance-time">
                          <LogOut size={14} />
                          {item.checkOut}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`attendance-status ${item.status.toLowerCase().replace(" ", "-")}`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`punctuality-badge ${
                            item.checkIn === "--"
                              ? "not-checked-in"
                              : getPunctuality(item.checkIn).minutes
                                ? "late"
                                : "on-time"
                          }`}
                        >
                          {getPunctuality(item.checkIn).label}
                        </span>
                      </td>

                      <td>
                        <span className="working-hours-badge">
                          {calculateWorkingHours(item.checkIn, item.checkOut)}
                        </span>
                      </td>

                      <td>
                        <div className="attendance-actions">
                          <button
                            className="checkin-btn"
                            onClick={() => checkIn(item._id)}
                            disabled={
                              item.status === "On Leave" ||
                              item.checkIn !== "--"
                            }
                          >
                            Check In
                          </button>

                          <button
                            className="checkout-btn"
                            onClick={() => checkOut(item._id)}
                            disabled={
                              item.checkIn === "--" ||
                              item.checkOut !== "--"
                            }
                          >
                            Check Out
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredRecords.length === 0 && (
                    <tr>
                      <td colSpan="8" className="attendance-empty">
                        No employees found.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Attendance;