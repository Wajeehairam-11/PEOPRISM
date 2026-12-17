import { useEffect, useState } from "react";

import {
  CalendarDays,
  Users,
  UserCheck,
  UserX,
  Search,
  LogIn,
  LogOut,
  Info,
  X,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useGuestData } from "../context/GuestDataContext";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API_URL = `${API_BASE_URL}/attendance`;

function getToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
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
  const lateMinutes = checkInMinutes - 550;

  if (lateMinutes > 0) {
    return {
      label: `${lateMinutes} min late`,
      minutes: lateMinutes,
    };
  }

  return {
    label: "On Time",
    minutes: 0,
  };
}

function calculateWorkingHours(checkIn, checkOut) {
  if (
    !checkIn ||
    !checkOut ||
    checkIn === "--" ||
    checkOut === "--"
  ) {
    return "--";
  }

  const convertToMinutes = (time) => {
    const [clock, period] = time.split(" ");

    let [hours, minutes] = clock.split(":").map(Number);

    if (period === "PM" && hours !== 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;

    return hours * 60 + minutes;
  };

  const start = convertToMinutes(checkIn);
  const end = convertToMinutes(checkOut);

  if (Number.isNaN(start) || Number.isNaN(end)) {
    return "--";
  }

  let totalMinutes = end - start;

  if (totalMinutes < 0) {
    totalMinutes += 24 * 60;
  }

  return `${Math.floor(totalMinutes / 60)}h ${
    totalMinutes % 60
  }m`;
}

function Attendance() {
  const {
    user,
    isGuest,
    guestView,
    isAdmin,
    isManager,
    isEmployee,
  } = useAuth();

  const {
    attendance: guestAttendance,
    employees: guestEmployees,
  } = useGuestData();

  const isGuestEmployeePreview =
    isGuest && guestView === "employee";

  const isPersonalView =
    isEmployee || isGuestEmployeePreview;

  const canMarkOwnAttendance = !isGuest;

  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [guestNotice, setGuestNotice] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const today = getToday();

  const currentUserId = String(
    user?._id || user?.id || ""
  );

  // -------------------- GUEST RESTRICTION --------------------

  const showGuestRestriction = () => {
    setGuestNotice(true);
  };

  // -------------------- FETCH ATTENDANCE --------------------

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      setError("");

      // GUEST DATA
      if (isGuest) {
        const sampleRecords = Array.isArray(guestAttendance)
          ? guestAttendance
          : [];

        const todayRecords = sampleRecords.filter(
          (record) => record.date === today
        );

        const recordsToShow =
          todayRecords.length > 0
            ? todayRecords
            : sampleRecords;

        const formattedRecords = recordsToShow.map(
          (record) => {
            const employee = guestEmployees.find(
              (item) =>
                item._id === record.employeeId ||
                item.employeeId === record.employeeId
            );

            return {
              ...record,

              employeeName:
                record.employeeName ||
                employee?.name ||
                `${employee?.firstName || ""} ${
                  employee?.lastName || ""
                }`.trim() ||
                "Sample Employee",

              role:
                employee?.role ||
                employee?.designation ||
                "Employee",

              department:
                employee?.department || "Not assigned",

              checkIn: record.checkIn || "--",
              checkOut: record.checkOut || "--",
              status: record.status || "Not Checked In",
            };
          }
        );

        const employeePreviewRecords =
          isGuestEmployeePreview
            ? formattedRecords.filter((record) => {
                const employee = guestEmployees.find(
                  (item) => item._id === "E001"
                );

                const employeeName =
                  employee?.name ||
                  `${employee?.firstName || ""} ${
                    employee?.lastName || ""
                  }`.trim();

                return (
                  record.employeeId === "E001" ||
                  record.employee === "E001" ||
                  record.employeeName?.toLowerCase() ===
                    employeeName.toLowerCase()
                );
              })
            : formattedRecords;

        setRecords(employeePreviewRecords);
        return;
      }

      // REGISTERED USER DATA
      const token = localStorage.getItem("peoprism_token");

      if (!token) {
        setRecords([]);

        throw new Error(
          "Please login again to view attendance."
        );
      }

      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to fetch attendance records."
        );
      }

      setRecords(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.message || "Unable to load attendance records."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [
    isGuest,
    isGuestEmployeePreview,
    user,
    guestAttendance,
    guestEmployees,
  ]);

  // -------------------- TODAY'S PERSONAL RECORD --------------------

  const myTodayRecord = records.find((item) => {
    const recordUserId = String(
      item.user?._id || item.user || ""
    );

    return (
      item.date === today &&
      currentUserId &&
      recordUserId === currentUserId
    );
  });

  // Employee compatibility: older employee records may not have
  // the same user reference format as newly created records.
  const employeeTodayRecord = records.find(
    (item) =>
      item.date === today &&
      (
        String(item.user?._id || item.user || "") ===
          currentUserId ||
        String(item.employeeName || "").toLowerCase() ===
          String(user?.name || "").toLowerCase()
      )
  );

  const todayRecord = isEmployee
    ? employeeTodayRecord
    : myTodayRecord;

  // -------------------- STATISTICS --------------------

  const present = records.filter((item) =>
    ["Present", "Late"].includes(item.status)
  ).length;

  const absent = records.filter(
    (item) => item.status === "Absent"
  ).length;

  const onLeave = records.filter(
    (item) => item.status === "On Leave"
  ).length;

  const inactive = records.filter(
    (item) =>
      item.status === "Inactive" ||
      item.employmentStatus === "Inactive"
  ).length;

  const eligibleRecords = records.filter(
    (item) =>
      item.status !== "Inactive" &&
      item.employmentStatus !== "Inactive" &&
      item.status !== "On Leave"
  );

  const attendanceRate = eligibleRecords.length
    ? (present / eligibleRecords.length) * 100
    : 0;

  // -------------------- SEARCH --------------------

  const filteredRecords = records.filter((item) =>
    `${item.employeeName || ""} ${item.role || ""} ${
      item.department || ""
    }`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // -------------------- API HELPER --------------------

  const getAuthHeaders = () => {
    const token = localStorage.getItem("peoprism_token");

    if (!token) {
      throw new Error("Please login again.");
    }

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  };

  // -------------------- CHECK IN --------------------

  const checkIn = async (id = null) => {
    if (isGuest) {
      showGuestRestriction();
      return;
    }

    if (actionLoading) return;

    // Prevent duplicate personal check-in.
    if (
      !id &&
      todayRecord &&
      todayRecord.checkIn &&
      todayRecord.checkIn !== "--"
    ) {
      setError("You have already checked in today.");
      return;
    }

    try {
      setActionLoading(true);
      setError("");

      const headers = getAuthHeaders();

      let response;

      // EMPLOYEE / ADMIN / MANAGER PERSONAL CHECK-IN
      // No employeeId is sent for personal attendance.
      if (isEmployee || !id) {
        response = await fetch(API_URL, {
          method: "POST",
          headers,
          body: JSON.stringify({}),
        });
      } else {
        // ADMIN / MANAGER: CHECK-IN FOR AN EMPLOYEE
        const record = records.find(
          (item) => item._id === id
        );

        if (!record) {
          throw new Error("Attendance record not found.");
        }

        const currentTime = new Date().toLocaleTimeString(
          "en-US",
          {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Asia/Kolkata",
          }
        );

        response = await fetch(`${API_URL}/${id}`, {
          method: "PUT",
          headers,
          body: JSON.stringify({
            checkIn: currentTime,

            status:
              getPunctuality(currentTime).minutes > 0
                ? "Late"
                : "Present",
          }),
        });
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Check-in failed."
        );
      }

      await fetchAttendance();
    } catch (err) {
      setError(err.message || "Check-in failed.");
    } finally {
      setActionLoading(false);
    }
  };

  // -------------------- CHECK OUT --------------------

  const checkOut = async (id) => {
    if (isGuest) {
      showGuestRestriction();
      return;
    }

    if (actionLoading) return;

    const record = records.find(
      (item) => item._id === id
    );

    if (
      !record ||
      !record.checkIn ||
      record.checkIn === "--" ||
      (record.checkOut && record.checkOut !== "--")
    ) {
      return;
    }

    try {
      setActionLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",

        headers: getAuthHeaders(),

        body: JSON.stringify({
          checkOut: new Date().toLocaleTimeString(
            "en-US",
            {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "Asia/Kolkata",
            }
          ),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Check-out failed."
        );
      }

      await fetchAttendance();
    } catch (err) {
      setError(err.message || "Check-out failed.");
    } finally {
      setActionLoading(false);
    }
  };

  // -------------------- ROLE-BASED ACTION VISIBILITY --------------------

  const canTakeAttendanceAction = (item) => {
    if (isGuest) return false;

    if (isAdmin) return true;

    if (isManager) {
      return (
        String(item.department || "").toLowerCase() ===
        String(user?.department || "").toLowerCase()
      );
    }

    if (isEmployee) {
      return (
        String(item.user?._id || item.user || "") ===
          currentUserId ||
        String(item.employeeName || "").toLowerCase() ===
          String(user?.name || "").toLowerCase()
      );
    }

    return false;
  };

  // -------------------- STATISTICS CARDS --------------------

  const stats = [
    {
      label: isPersonalView
        ? "My Attendance Records"
        : "Attendance Records",
      value: records.length,
      icon: Users,
      color: "purple",
    },
    {
      label: "Present Today",
      value: present,
      icon: UserCheck,
      color: "green",
    },
    {
      label: "Absent Today",
      value: absent,
      icon: UserX,
      color: "red",
    },
    {
      label: "On Leave",
      value: onLeave,
      icon: CalendarDays,
      color: "orange",
    },
  ];

  const isUnavailable = (item) =>
    [
      "On Leave",
      "Inactive",
    ].includes(item.status) ||
    [
      "On Leave",
      "Inactive",
    ].includes(item.employmentStatus);

  // -------------------- RENDER --------------------

  return (
    <div className="attendance-page">

      {/* GUEST DEMO BANNER */}

      {isGuest && (
        <div
          className="guest-demo-banner"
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
          <Info size={20} />

          <div>
            <strong>
              Guest Demo Mode — Sample Data
            </strong>

            <p
              style={{
                margin: "4px 0 0",
                fontSize: "13px",
              }}
            >
              {isGuestEmployeePreview
                ? "You are viewing a sample employee's personal attendance records."
                : "You are viewing sample attendance records. Changes are available only to registered users."}
            </p>
          </div>
        </div>
      )}

      {/* HEADER */}

      <div className="attendance-header">
        <div>
          <p className="attendance-breadcrumb">
            WORKSPACE / ATTENDANCE
          </p>

          <h1>
            {isPersonalView
              ? "My Attendance"
              : "Attendance Management"}
          </h1>

          <p>
            Track employee attendance and manage daily work hours.
          </p>
        </div>

        <div
          style={{
            width: "440px",
            maxWidth: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "stretch",
            gap: "12px",
            flexShrink: 0,
          }}
        >
          <div
            className="attendance-date"
            style={{ alignSelf: "flex-end" }}
          >
            <CalendarDays size={18} />

            {new Date().toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>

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
              }}
            >
              <Info size={18} />

              <span>
                This feature is available for registered users only.
                Create an account to add and manage your data.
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
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div className="employee-error" role="alert">
          {error}
        </div>
      )}

      {/* PERSONAL CHECK IN / CHECK OUT PANEL */}

<h2 style={{ color: "red" }}>
  TEST - UPDATED ATTENDANCE PAGE
</h2>
      {canMarkOwnAttendance && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
            padding: "20px 22px",
            marginBottom: "22px",
            background: "#E7F7F4",
            border: "1px solid #B8E3DC",
            borderRadius: "14px",
          }}
        >
          <div>
            <h3
              style={{
                margin: "0 0 6px",
                color: "#075E63",
              }}
            >
              My Daily Attendance
            </h3>

            <p
              style={{
                margin: 0,
                fontSize: "13px",
                color: "#477B78",
              }}
            >
              {todayRecord?.checkIn &&
              todayRecord.checkIn !== "--"
                ? todayRecord.checkOut &&
                  todayRecord.checkOut !== "--"
                  ? `You completed your attendance today. Check-in: ${todayRecord.checkIn}`
                  : `Checked in at ${todayRecord.checkIn}. Don't forget to check out.`
                : "You haven't checked in today. Mark your attendance here."}
            </p>
          </div>

          {!todayRecord ||
          !todayRecord.checkIn ||
          todayRecord.checkIn === "--" ? (
            <button
              type="button"
              className="checkin-btn"
              onClick={() => checkIn()}
              disabled={loading || actionLoading}
              style={{
                padding: "12px 22px",
                opacity: actionLoading ? 0.7 : 1,
                cursor: actionLoading ? "wait" : "pointer",
              }}
            >
              <LogIn size={16} style={{ marginRight: 7 }} />

              {actionLoading ? "Please wait..." : "Check In"}
            </button>
          ) : todayRecord.checkOut &&
            todayRecord.checkOut !== "--" ? (
            <span
              style={{
                padding: "11px 18px",
                borderRadius: "9px",
                background: "#D0EFE5",
                color: "#08744D",
                fontWeight: 600,
              }}
            >
              Attendance Completed
            </span>
          ) : (
            <button
              type="button"
              className="checkout-btn"
              onClick={() => checkOut(todayRecord._id)}
              disabled={loading || actionLoading}
              style={{
                padding: "12px 22px",
                opacity: actionLoading ? 0.7 : 1,
                cursor: actionLoading ? "wait" : "pointer",
              }}
            >
              <LogOut size={16} style={{ marginRight: 7 }} />

              {actionLoading
                ? "Please wait..."
                : "Check Out"}
            </button>
          )}
        </div>
      )}

      {/* STATISTICS */}

      <div className="attendance-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              className="attendance-stat-card"
              key={stat.label}
            >
              <div
                className={`attendance-stat-icon ${stat.color}`}
              >
                <Icon size={22} />
              </div>

              <div>
                <p>{stat.label}</p>

                <h2>
                  {loading ? "..." : stat.value}
                </h2>
              </div>
            </div>
          );
        })}
      </div>

      {/* OVERVIEW */}

      <div className="attendance-overview">
        <div>
          <div className="attendance-overview-heading">
            <h2>
              {isPersonalView
                ? "My Attendance Overview"
                : "Today's Attendance Overview"}
            </h2>

            <span>Daily Summary</span>
          </div>

          <div className="attendance-progress">
            <div className="attendance-progress-bar">
              <div
                className="attendance-progress-fill"
                style={{
                  width: `${attendanceRate}%`,
                }}
              />
            </div>

            <div className="attendance-progress-labels">
              <span>
                {attendanceRate.toFixed(1)}% Present
              </span>

              <span>
                {records.length} Records
              </span>
            </div>
          </div>
        </div>

        <div className="attendance-legend">
          <span>
            <i className="legend-present" />
            Present
          </span>

          <span>
            <i className="legend-absent" />
            Absent
          </span>

          <span>
            <i className="legend-leave" />
            On Leave
          </span>
        </div>
      </div>

      {/* ATTENDANCE TABLE */}

      <div className="attendance-table-card">
        <div className="attendance-table-header">
          <div>
            <h2>
              {isPersonalView
                ? "My Daily Attendance"
                : "Daily Attendance"}
            </h2>

            <p>
              Monitor employee check-in and check-out records.
            </p>
          </div>

          <div className="attendance-search">
            <Search size={17} />

            <input
              type="text"
              placeholder={
                isPersonalView
                  ? "Search my attendance..."
                  : "Search employees..."
              }
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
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
                  <td
                    colSpan="8"
                    className="attendance-empty"
                  >
                    Loading attendance...
                  </td>
                </tr>
              ) : error && records.length === 0 ? (
                <tr>
                  <td
                    colSpan="8"
                    className="attendance-empty"
                  >
                    {error}
                  </td>
                </tr>
              ) : (
                <>
                  {filteredRecords.map((item) => {
                    const canAct =
                      canTakeAttendanceAction(item);

                    const unavailable =
                      isUnavailable(item);

                    const canCheckIn =
                      canAct &&
                      !unavailable &&
                      (!item.checkIn ||
                        item.checkIn === "--");

                    const canCheckOut =
                      canAct &&
                      !unavailable &&
                      item.checkIn &&
                      item.checkIn !== "--" &&
                      (!item.checkOut ||
                        item.checkOut === "--");

                    return (
                      <tr key={item._id}>
                        <td>
                          <div className="attendance-employee">
                            <div className="attendance-avatar">
                              {item.employeeName
                                ?.split(" ")
                                .map((word) => word[0])
                                .join("")}
                            </div>

                            <div>
                              <strong>
                                {item.employeeName}
                              </strong>

                              <span>
                                {item.role || "Employee"}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td>
                          {item.department || "Not assigned"}
                        </td>

                        <td>
                          <span className="attendance-time">
                            <LogIn size={14} />
                            {item.checkIn || "--"}
                          </span>
                        </td>

                        <td>
                          <span className="attendance-time">
                            <LogOut size={14} />
                            {item.checkOut || "--"}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`attendance-status ${
                              (item.status || "")
                                .toLowerCase()
                                .replace(/\s+/g, "-")
                            }`}
                          >
                            {item.status}
                          </span>
                        </td>

                        <td>
                          <span
                            className={`punctuality-badge ${
                              !item.checkIn ||
                              item.checkIn === "--"
                                ? "not-checked-in"
                                : getPunctuality(
                                    item.checkIn
                                  ).minutes
                                ? "late"
                                : "on-time"
                            }`}
                          >
                            {getPunctuality(
                              item.checkIn
                            ).label}
                          </span>
                        </td>

                        <td>
                          <span className="working-hours-badge">
                            {calculateWorkingHours(
                              item.checkIn,
                              item.checkOut
                            )}
                          </span>
                        </td>

                        <td>
                          <div className="attendance-actions">
                            {canAct ? (
                              <>
                                {isEmployee ? (
                                  <span>
                                    {item.checkOut &&
                                    item.checkOut !== "--"
                                      ? "Completed"
                                      : item.checkIn &&
                                        item.checkIn !== "--"
                                      ? "Checked In"
                                      : "Use Check In above"}
                                  </span>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      className="checkin-btn"
                                      onClick={() =>
                                        checkIn(item._id)
                                      }
                                      disabled={
                                        !canCheckIn ||
                                        actionLoading
                                      }
                                    >
                                      Check In
                                    </button>

                                    <button
                                      type="button"
                                      className="checkout-btn"
                                      onClick={() =>
                                        checkOut(item._id)
                                      }
                                      disabled={
                                        !canCheckOut ||
                                        actionLoading
                                      }
                                    >
                                      Check Out
                                    </button>
                                  </>
                                )}
                              </>
                            ) : (
                              <span>View Only</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredRecords.length === 0 && (
                    <tr>
                      <td
                        colSpan="8"
                        className="attendance-empty"
                      >
                        No attendance records found.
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
