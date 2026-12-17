import { useEffect, useMemo, useState } from "react";

import {
  Users,
  UserCheck,
  CalendarDays,
  TrendingUp,
  Download,
  BriefcaseBusiness,
  Clock,
  ClipboardList,
  Info,
  X,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import { useAuth } from "../context/AuthContext";
import { useGuestData } from "../context/GuestDataContext";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const CHART_COLORS = [
  "#075E63",
  "#00C9C8",
  "#20A486",
  "#8BE0D0",
  "#71858A",
  "#D9A441",
];

const getDateKey = (date) => {
  if (!date) return "";

  if (
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}/.test(date)
  ) {
    return date.slice(0, 10);
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getToday = () => {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getEmployeeName = (employee) => {
  if (employee.name) return employee.name;

  return `${employee.firstName || ""} ${
    employee.lastName || ""
  }`.trim();
};

const getEmployeeStatus = (employee) => {
  return employee.employmentStatus || employee.status || "Active";
};

function Reports() {
  const { isGuest, isAdmin, isManager } = useAuth();

  const canExport =
    !isGuest && (isAdmin || isManager);

  const {
    employees: guestEmployees,
    departments: guestDepartments,
    attendance: guestAttendance,
    leaves: guestLeaves,
    performance: guestPerformance,
  } = useGuestData();

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [performance, setPerformance] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [guestNotice, setGuestNotice] = useState(false);

  // LOAD REPORT DATA

  useEffect(() => {
    let active = true;

    const loadReports = async () => {
      setLoading(true);
      setError("");

      // GUEST MODE

      if (isGuest) {
        setEmployees(guestEmployees);
        setDepartments(guestDepartments);
        setAttendance(guestAttendance);
        setLeaves(guestLeaves);
        setPerformance(guestPerformance);

        setLoading(false);
        return;
      }

      const token = localStorage.getItem("peoprism_token");

      if (!token) {
        setEmployees([]);
        setDepartments([]);
        setAttendance([]);
        setLeaves([]);
        setPerformance([]);

        setLoading(false);
        setError("Please login to view your reports.");
        return;
      }

      try {
        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const endpoints = [
          "employees",
          "departments",
          "attendance",
          "leaves",
          "performance",
        ];

        const responses = await Promise.all(
          endpoints.map((endpoint) =>
            fetch(`${API_BASE}/${endpoint}`, { headers })
          )
        );

        if (
          responses.some(
            (response) => response.status === 401
          )
        ) {
          throw new Error(
            "Session expired. Please login again."
          );
        }

        if (responses.some((response) => !response.ok)) {
          throw new Error("Unable to load report data.");
        }

        const results = await Promise.all(
          responses.map((response) => response.json())
        );

        if (!active) return;

        setEmployees(
          Array.isArray(results[0]) ? results[0] : []
        );

        setDepartments(
          Array.isArray(results[1]) ? results[1] : []
        );

        setAttendance(
          Array.isArray(results[2]) ? results[2] : []
        );

        setLeaves(
          Array.isArray(results[3]) ? results[3] : []
        );

        setPerformance(
          Array.isArray(results[4]) ? results[4] : []
        );
      } catch (err) {
        if (!active) return;

        console.error("Reports loading error:", err);

        setError(
          err.message ||
            "Something went wrong while loading reports."
        );

        setEmployees([]);
        setDepartments([]);
        setAttendance([]);
        setLeaves([]);
        setPerformance([]);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadReports();

    return () => {
      active = false;
    };
  }, [
    isGuest,
    guestEmployees,
    guestDepartments,
    guestAttendance,
    guestLeaves,
    guestPerformance,
  ]);

  // DATE AND ATTENDANCE

  const today = getToday();

  const todayAttendance = useMemo(
    () =>
      attendance.filter(
        (item) => getDateKey(item.date) === today
      ),
    [attendance, today]
  );

  // EMPLOYEE STATISTICS

  const totalEmployees = employees.length;

  const activeEmployees = employees.filter(
    (employee) =>
      String(getEmployeeStatus(employee)).toLowerCase() ===
      "active"
  ).length;

  const inactiveEmployees = employees.filter(
    (employee) =>
      String(getEmployeeStatus(employee)).toLowerCase() ===
      "inactive"
  ).length;

  const totalDepartments = departments.length;

  // ATTENDANCE STATISTICS

  const presentToday = todayAttendance.filter(
    (item) => item.status === "Present"
  ).length;

  const lateToday = todayAttendance.filter(
    (item) => item.status === "Late"
  ).length;

  const absentToday = todayAttendance.filter(
    (item) => item.status === "Absent"
  ).length;

  const onLeaveToday = todayAttendance.filter(
    (item) => item.status === "On Leave"
  ).length;

  // Exclude On Leave and Inactive records from attendance rate.

  const eligibleAttendance = todayAttendance.filter(
    (item) =>
      !["On Leave", "Inactive"].includes(item.status)
  );

  const attendanceRate =
    eligibleAttendance.length > 0
      ? Math.round(
          ((presentToday + lateToday) /
            eligibleAttendance.length) *
            100
        )
      : 0;

  // LEAVE STATISTICS

  const pendingLeaves = leaves.filter(
    (leave) =>
      String(leave.status || "").toLowerCase() ===
      "pending"
  ).length;

  const approvedLeaves = leaves.filter(
    (leave) =>
      String(leave.status || "").toLowerCase() ===
      "approved"
  ).length;

  const rejectedLeaves = leaves.filter(
    (leave) =>
      String(leave.status || "").toLowerCase() ===
      "rejected"
  ).length;

  // PERFORMANCE STATISTICS

  const averageRating =
    performance.length > 0
      ? (
          performance.reduce(
            (total, item) =>
              total + (Number(item.rating) || 0),
            0
          ) / performance.length
        ).toFixed(1)
      : "0.0";

  // DEPARTMENT CHART DATA

  const departmentData = departments.map((department) => {
    const departmentEmployees = employees.filter(
      (employee) =>
        String(employee.department || "").toLowerCase() ===
        String(department.name || "").toLowerCase()
    );

    return {
      name: department.name,
      employees: departmentEmployees.length,
    };
  });

  // LEAVE CHART DATA

  const leaveCategoryData = Object.values(
    leaves.reduce((result, leave) => {
      const category =
        leave.leaveType || leave.type || "Other";

      if (!result[category]) {
        result[category] = {
          name: category,
          value: 0,
        };
      }

      result[category].value += 1;

      return result;
    }, {})
  );

  // CSV EXPORT

  const exportCSV = () => {
    if (!canExport) return;

    const rows = [
      ["PEOPRISM Workforce Report"],
      ["Generated On", new Date().toLocaleString()],
      [],
      ["EMPLOYEE SUMMARY"],
      ["Total Employees", totalEmployees],
      ["Active Employees", activeEmployees],
      ["Inactive Employees", inactiveEmployees],
      ["Total Departments", totalDepartments],
      [],
      ["TODAY'S ATTENDANCE"],
      ["Present", presentToday],
      ["Late", lateToday],
      ["Absent", absentToday],
      ["On Leave", onLeaveToday],
      ["Attendance Rate", `${attendanceRate}%`],
      [],
      ["LEAVE SUMMARY"],
      ["Total Requests", leaves.length],
      ["Approved", approvedLeaves],
      ["Pending", pendingLeaves],
      ["Rejected", rejectedLeaves],
      [],
      ["PERFORMANCE SUMMARY"],
      ["Total Reviews", performance.length],
      ["Average Rating", averageRating],
      [],
      ["EMPLOYEE DETAILS"],
      [
        "Name",
        "Email",
        "Role",
        "Department",
        "Salary",
        "Status",
      ],
      ...employees.map((employee) => [
        getEmployeeName(employee),
        employee.email || "",
        employee.designation || employee.role || "",
        employee.department || "",
        employee.salary || 0,
        getEmployeeStatus(employee),
      ]),
    ];

    // CSV FORMULA INJECTION PROTECTION

    const csvContent = rows
      .map((row) =>
        row
          .map((value) => {
            let safeValue = String(value ?? "");

            if (/^[\s]*[=+\-@]/.test(safeValue)) {
              safeValue = `'${safeValue}`;
            }

            safeValue = safeValue.replace(/"/g, '""');

            return `"${safeValue}"`;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      {
        type: "text/csv;charset=utf-8;",
      }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "PEOPRISM_Workforce_Report.csv";

    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  };

  const handleExportClick = () => {
    if (!canExport) {
      setGuestNotice(true);
      return;
    }

    exportCSV();
  };

  // CARD STYLES

  const cardStyle = {
    background: "#FFFFFF",
    border: "1px solid #D4EAE7",
    borderRadius: "16px",
    padding: "20px",
    minWidth: 0,
  };

  const statValueStyle = {
    fontSize: "27px",
    fontWeight: 700,
    color: "#172C35",
    margin: "12px 0 4px",
  };

  if (loading) {
    return (
      <div className="reports-page">
        <h2>Loading reports...</h2>
      </div>
    );
  }

  return (
    <div className="reports-page">

      {/* GUEST DEMO BANNER */}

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
              You are exploring PEOPRISM using dummy workforce
              data. These reports are for demonstration purposes
              only and do not contain real employee records.
            </p>
          </div>
        </div>
      )}

      {/* PAGE HEADER */}

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          flexWrap: "wrap",
          marginBottom: "24px",
        }}
      >
        <div>
          <h1>Reports & Analytics</h1>

          <p
            style={{
              color: "#71858A",
              marginTop: "6px",
            }}
          >
            Workforce insights and organizational performance.
          </p>
        </div>

        {/* EXPORT BUTTON */}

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
          <button
            type="button"
            onClick={handleExportClick}
            style={{
              background: "#075E63",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "10px",
              padding: "12px 18px",
              display: "flex",
              alignItems: "center",
              gap: "9px",
              cursor: "pointer",
              fontWeight: 600,
              alignSelf: "flex-end",
            }}
          >
            <Download size={18} />
            Export CSV
          </button>

          {/* EXPORT RESTRICTION MESSAGE */}

          {guestNotice && (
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
              <Info
                size={18}
                style={{ flexShrink: 0 }}
              />

              <span>
                CSV export is available for registered Admin
                and Manager accounts only.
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

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          style={{
            padding: "14px",
            marginBottom: "20px",
            borderRadius: "10px",
            background: "#FCEBED",
            color: "#D94F5C",
          }}
        >
          {error}
        </div>
      )}

      {/* STATISTICS */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(190px, 1fr))",
          gap: "16px",
          marginBottom: "24px",
        }}
      >
        <div style={cardStyle}>
          <Users color="#075E63" size={23} />

          <p
            style={{
              color: "#71858A",
              marginTop: "12px",
            }}
          >
            Total Employees
          </p>

          <h2 style={statValueStyle}>
            {totalEmployees}
          </h2>

          <small style={{ color: "#71858A" }}>
            {activeEmployees} active employees
          </small>
        </div>

        <div style={cardStyle}>
          <BriefcaseBusiness color="#00A9A5" size={23} />

          <p
            style={{
              color: "#71858A",
              marginTop: "12px",
            }}
          >
            Departments
          </p>

          <h2 style={statValueStyle}>
            {totalDepartments}
          </h2>

          <small style={{ color: "#71858A" }}>
            Across the organization
          </small>
        </div>

        <div style={cardStyle}>
          <UserCheck color="#20A486" size={23} />

          <p
            style={{
              color: "#71858A",
              marginTop: "12px",
            }}
          >
            Attendance Rate
          </p>

          <h2 style={statValueStyle}>
            {attendanceRate}%
          </h2>

          <small style={{ color: "#71858A" }}>
            Today's attendance
          </small>
        </div>

        <div style={cardStyle}>
          <CalendarDays color="#D9A441" size={23} />

          <p
            style={{
              color: "#71858A",
              marginTop: "12px",
            }}
          >
            Pending Leaves
          </p>

          <h2 style={statValueStyle}>
            {pendingLeaves}
          </h2>

          <small style={{ color: "#71858A" }}>
            Awaiting approval
          </small>
        </div>
      </div>

      {/* CHARTS */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "20px",
          marginBottom: "24px",
        }}
      >
        <div style={cardStyle}>
          <h3
            style={{
              marginBottom: "20px",
              color: "#172C35",
            }}
          >
            Department-wise Workforce
          </h3>

          {departmentData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={departmentData}>
                <CartesianGrid strokeDasharray="3 3" />

                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11 }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={65}
                />

                <YAxis allowDecimals={false} />

                <Tooltip />

                <Bar
                  dataKey="employees"
                  fill="#00C9C8"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p>No department data available.</p>
          )}
        </div>

        <div style={cardStyle}>
          <h3
            style={{
              marginBottom: "20px",
              color: "#172C35",
            }}
          >
            Leave Categories
          </h3>

          {leaveCategoryData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={leaveCategoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label
                >
                  {leaveCategoryData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={
                        CHART_COLORS[
                          index % CHART_COLORS.length
                        ]
                      }
                    />
                  ))}
                </Pie>

                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p>No leave requests available.</p>
          )}
        </div>
      </div>

      {/* ATTENDANCE, LEAVES AND PERFORMANCE */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "20px",
          marginBottom: "24px",
        }}
      >
        <div style={cardStyle}>
          <h3 style={{ marginBottom: "18px" }}>
            Today's Attendance
          </h3>

          <div style={{ display: "grid", gap: "14px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span>Present</span>
              <strong>{presentToday}</strong>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span>Late</span>
              <strong>{lateToday}</strong>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span>Absent</span>
              <strong>{absentToday}</strong>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span>On Leave</span>
              <strong>{onLeaveToday}</strong>
            </div>

            <div
              style={{
                height: "9px",
                borderRadius: "10px",
                background: "#DDF2EF",
                overflow: "hidden",
                marginTop: "6px",
              }}
            >
              <div
                style={{
                  height: "100%",
                  width: `${attendanceRate}%`,
                  background: "#00C9C8",
                  borderRadius: "10px",
                }}
              />
            </div>

            <strong style={{ color: "#075E63" }}>
              {attendanceRate}% attendance rate
            </strong>
          </div>
        </div>

        <div style={cardStyle}>
          <h3 style={{ marginBottom: "18px" }}>
            Leave Request Summary
          </h3>

          <div style={{ display: "grid", gap: "16px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span>Total Requests</span>
              <strong>{leaves.length}</strong>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span style={{ color: "#20A486" }}>
                Approved
              </span>
              <strong>{approvedLeaves}</strong>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span style={{ color: "#D9A441" }}>
                Pending
              </span>
              <strong>{pendingLeaves}</strong>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span style={{ color: "#D94F5C" }}>
                Rejected
              </span>
              <strong>{rejectedLeaves}</strong>
            </div>
          </div>
        </div>

        <div style={cardStyle}>
          <h3 style={{ marginBottom: "18px" }}>
            Performance Overview
          </h3>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <TrendingUp size={30} color="#20A486" />

            <div>
              <h2
                style={{
                  fontSize: "30px",
                  color: "#075E63",
                }}
              >
                {averageRating}

                <span
                  style={{
                    fontSize: "15px",
                    color: "#71858A",
                  }}
                >
                  {" "}/ 5
                </span>
              </h2>

              <p
                style={{
                  color: "#71858A",
                  fontSize: "13px",
                }}
              >
                Average performance rating
              </p>
            </div>
          </div>

          <p
            style={{
              marginTop: "18px",
              color: "#71858A",
            }}
          >
            Total performance reviews:{" "}
            <strong>{performance.length}</strong>
          </p>
        </div>
      </div>

      {/* WORKFORCE INSIGHTS */}

      <div style={cardStyle}>
        <h3 style={{ marginBottom: "18px" }}>
          Workforce Insights
        </h3>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "18px",
          }}
        >
          <div>
            <UserCheck color="#20A486" size={22} />

            <p
              style={{
                color: "#71858A",
                marginTop: "8px",
              }}
            >
              Active Employees
            </p>

            <h2 style={{ color: "#172C35" }}>
              {activeEmployees}
            </h2>
          </div>

          <div>
            <Users color="#075E63" size={22} />

            <p
              style={{
                color: "#71858A",
                marginTop: "8px",
              }}
            >
              Inactive Employees
            </p>

            <h2 style={{ color: "#172C35" }}>
              {inactiveEmployees}
            </h2>
          </div>

          <div>
            <ClipboardList color="#00A9A5" size={22} />

            <p
              style={{
                color: "#71858A",
                marginTop: "8px",
              }}
            >
              Performance Reviews
            </p>

            <h2 style={{ color: "#172C35" }}>
              {performance.length}
            </h2>
          </div>

          <div>
            <Clock color="#D9A441" size={22} />

            <p
              style={{
                color: "#71858A",
                marginTop: "8px",
              }}
            >
              Attendance Records Today
            </p>

            <h2 style={{ color: "#172C35" }}>
              {todayAttendance.length}
            </h2>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Reports;