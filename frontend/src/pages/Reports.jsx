import { useEffect, useState } from "react";

import {
  Users,
  UserCheck,
  CalendarDays,
  TrendingUp,
  Download,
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

const API_BASE = "http://localhost:5000/api";

const COLORS = ["#9847B5", "#FF786F", "#E8A1BD"];

function Reports() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const [
          employeeRes,
          departmentRes,
          attendanceRes,
          leaveRes,
          performanceRes,
        ] = await Promise.all([
          fetch(`${API_BASE}/employees`),
          fetch(`${API_BASE}/departments`),
          fetch(`${API_BASE}/attendance`),
          fetch(`${API_BASE}/leaves`),
          fetch(`${API_BASE}/performance`),
        ]);

        if (
          !employeeRes.ok ||
          !departmentRes.ok ||
          !attendanceRes.ok ||
          !leaveRes.ok ||
          !performanceRes.ok
        ) {
          throw new Error("Unable to load report data.");
        }

        const [
          employeeData,
          departmentData,
          attendanceData,
          leaveData,
          performanceData,
        ] = await Promise.all([
          employeeRes.json(),
          departmentRes.json(),
          attendanceRes.json(),
          leaveRes.json(),
          performanceRes.json(),
        ]);

        setEmployees(employeeData);
        setDepartments(departmentData);
        setAttendance(attendanceData);
        setLeaves(leaveData);
        setPerformance(performanceData);
      } catch (error) {
        console.error("Reports Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchReports();
  }, []);

  const totalEmployees = employees.length;

  const activeEmployees = employees.filter(
    (item) => item.employmentStatus === "Active"
  ).length;

  const today = new Date().toLocaleDateString("en-CA");

  const todayAttendance = attendance.filter(
    (item) => item.date === today
  );

  const present = todayAttendance.filter(
    (item) => item.status === "Present"
  ).length;

  const absent = todayAttendance.filter(
    (item) => item.status === "Absent"
  ).length;

  const onLeave = todayAttendance.filter(
    (item) => item.status === "On Leave"
  ).length;

  const attendanceRate =
    todayAttendance.length > 0
      ? ((present / todayAttendance.length) * 100).toFixed(1)
      : "0.0";

  const attendanceData = [
    { name: "Present", value: present },
    { name: "Absent", value: absent },
    { name: "On Leave", value: onLeave },
  ];

  const allDepartmentNames = [
  ...new Set([
    ...departments.map((department) => department.name),
    ...employees.map((employee) => employee.department),
  ]),
].filter(Boolean);

const departmentData = allDepartmentNames.map((name) => ({
  name,
  employees: employees.filter(
    (employee) => employee.department === name
  ).length,
}));

  const leaveCategories = [
    "Casual Leave",
    "Sick Leave",
    "Annual Leave",
    "Other",
  ];

  const leaveData = leaveCategories.map((category) => ({
    name: category,
    requests:
      category === "Other"
        ? leaves.filter(
            (item) =>
              !leaveCategories.slice(0, 3).includes(item.leaveType)
          ).length
        : leaves.filter((item) => item.leaveType === category).length,
  }));

  const pendingLeaves = leaves.filter(
    (item) => item.status === "Pending"
  ).length;

  // Performance calculations
  const evaluatedEmployees = performance.length;

  const totalRating = performance.reduce(
    (sum, item) => sum + Number(item.rating || 0),
    0
  );

  const averageRating =
    evaluatedEmployees > 0
      ? (totalRating / evaluatedEmployees).toFixed(1)
      : "N/A";

  const totalGoals = performance.reduce(
    (sum, item) => sum + Number(item.goals || 0),
    0
  );

  const completedGoals = performance.reduce(
    (sum, item) => sum + Number(item.completed || 0),
    0
  );

  const performanceCompletion =
    totalGoals > 0
      ? ((completedGoals / totalGoals) * 100).toFixed(1)
      : "0.0";

  const downloadReport = () => {
    const generatedDate = new Date().toLocaleDateString("en-IN");

    const report = [
      ["PEOPRISM - Workforce Summary"],
      ["Generated On", generatedDate],
      [],
      ["Metric", "Value"],
      ["Total Employees", totalEmployees],
      ["Active Employees", activeEmployees],
      ["Departments", departments.length],
      ["Today's Attendance Rate", `${attendanceRate}%`],
      ["Pending Leaves", pendingLeaves],
      ["Employees Evaluated", evaluatedEmployees],
      ["Average Performance Rating", averageRating],
      ["Total Goals", totalGoals],
      ["Completed Goals", completedGoals],
      ["Performance Completion Rate", `${performanceCompletion}%`],
      [],
      ["Department", "Employees"],
      ...departmentData.map((item) => [item.name, item.employees]),
      [],
      [
        "Employee Name",
        "Email",
        "Department",
        "Designation",
        "Status",
        "Salary",
      ],
      ...employees.map((item) => [
        `${item.firstName} ${item.lastName || ""}`.trim(),
        item.email,
        item.department,
        item.designation,
        item.employmentStatus,
        item.salary,
      ]),
      [],
      ["Leave Category", "Requests"],
      ...leaveData.map((item) => [item.name, item.requests]),
      [],
      [
        "Performance Employee",
        "Role",
        "Department",
        "Rating",
        "Total Goals",
        "Completed Goals",
        "Feedback",
      ],
      ...performance.map((item) => [
        item.employeeName,
        item.role,
        item.department,
        item.rating,
        item.goals,
        item.completed,
        item.feedback,
      ]),
    ];

    const csvContent = report
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "PEOPRISM_Workforce_Report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="reports-page">
      <div className="reports-header">
        <div>
          <div className="reports-breadcrumb">
            WORKSPACE / REPORTS
          </div>

          <h1>Reports & Analytics</h1>

          <p>
            Monitor workforce insights and organizational performance.
          </p>
        </div>

        <button
          className="reports-download-btn"
          onClick={downloadReport}
          disabled={loading}
        >
          <Download size={16} />
          Export Report
        </button>
      </div>

      <div className="reports-stats">
        <div className="reports-stat-card">
          <div className="reports-stat-icon purple">
            <Users size={21} />
          </div>
          <p>Total Employees</p>
          <h2>{loading ? "..." : totalEmployees}</h2>
          <span>Across all employees</span>
        </div>

        <div className="reports-stat-card">
          <div className="reports-stat-icon green">
            <UserCheck size={21} />
          </div>
          <p>Active Employees</p>
          <h2>{loading ? "..." : activeEmployees}</h2>
          <span>Currently active</span>
        </div>

        <div className="reports-stat-card">
          <div className="reports-stat-icon orange">
            <CalendarDays size={21} />
          </div>
          <p>Attendance Rate</p>
          <h2>{loading ? "..." : `${attendanceRate}%`}</h2>
          <span>Today's attendance</span>
        </div>

        <div className="reports-stat-card">
          <div className="reports-stat-icon blue">
            <TrendingUp size={21} />
          </div>
          <p>Performance Rating</p>
          <h2>{loading ? "..." : averageRating === "N/A" ? "N/A" : `${averageRating}/5`}</h2>
          <span>
            {loading
              ? "Loading performance data"
              : `${evaluatedEmployees} employees evaluated`}
          </span>
        </div>
      </div>

      <div className="reports-charts-grid">
        <div className="reports-chart-card">
          <div className="reports-chart-heading">
            <h2>Department Distribution</h2>
            <p>Employee count by department</p>
          </div>

          <div className="reports-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                <Tooltip />

                <Bar
                  dataKey="employees"
                  fill="#9847B5"
                  radius={[6, 6, 0, 0]}
                  barSize={35}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="reports-chart-card">
          <div className="reports-chart-heading">
            <h2>Attendance Overview</h2>
            <p>Today's employee attendance distribution</p>
          </div>

          <div className="reports-pie-chart">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={attendanceData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  outerRadius={90}
                  innerRadius={55}
                  paddingAngle={3}
                >
                  {attendanceData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={COLORS[index]}
                    />
                  ))}
                </Pie>

                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="reports-bottom-grid">
        <div className="reports-chart-card">
          <div className="reports-chart-heading">
            <h2>Leave Request Summary</h2>
            <p>Leave applications by category</p>
          </div>

          <div className="reports-leave-list">
            {leaveData.map((item) => (
              <div className="reports-leave-item" key={item.name}>
                <span>{item.name}</span>
                <strong>{item.requests}</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="reports-chart-card reports-insight-card">
          <div className="reports-chart-heading">
            <h2>Workforce Insights</h2>
            <p>Quick organizational overview</p>
          </div>

          <div className="reports-insight-item">
            <span>Departments</span>
            <strong>{departments.length}</strong>
          </div>

          <div className="reports-insight-item">
            <span>Pending Leave Requests</span>
            <strong>{pendingLeaves}</strong>
          </div>

          <div className="reports-insight-item">
            <span>Attendance Records Today</span>
            <strong>{todayAttendance.length}</strong>
          </div>

          <div className="reports-insight-item">
            <span>Employees Evaluated</span>
            <strong>{evaluatedEmployees}</strong>
          </div>

          <div className="reports-insight-item">
            <span>Goals Completed</span>
            <strong>{completedGoals}/{totalGoals}</strong>
          </div>

          <div className="reports-insight-item">
            <span>Performance Completion</span>
            <strong>{performanceCompletion}%</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Reports;