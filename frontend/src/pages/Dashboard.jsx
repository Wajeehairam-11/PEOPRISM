import { useEffect, useState } from "react";

import {
  Users,
  UserCheck,
  Building2,
  CalendarCheck,
  ArrowUpRight,
  MoreHorizontal,
  TrendingUp,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";

const API_BASE = "http://localhost:5000/api";

const weeklyAttendance = [
  { day: "Mon", attendance: 88 },
  { day: "Tue", attendance: 92 },
  { day: "Wed", attendance: 85 },
  { day: "Thu", attendance: 96 },
  { day: "Fri", attendance: 94 },
  { day: "Sat", attendance: 89 },
  { day: "Sun", attendance: 95 },
];

const attendanceColors = ["#9847B5", "#FF786F", "#E8A1BD"];

function Dashboard({ profileName }) {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [employeeRes, departmentRes, attendanceRes, leaveRes] =
          await Promise.all([
            fetch(`${API_BASE}/employees`),
            fetch(`${API_BASE}/departments`),
            fetch(`${API_BASE}/attendance`),
            fetch(`${API_BASE}/leaves`),
          ]);

        if (
          !employeeRes.ok ||
          !departmentRes.ok ||
          !attendanceRes.ok ||
          !leaveRes.ok
        ) {
          throw new Error("Unable to load dashboard data.");
        }

        const [employeeData, departmentData, attendanceData, leaveData] =
          await Promise.all([
            employeeRes.json(),
            departmentRes.json(),
            attendanceRes.json(),
            leaveRes.json(),
          ]);

        setEmployees(employeeData);
        setDepartments(departmentData);
        setAttendance(attendanceData);
        setLeaves(leaveData);
      } catch (error) {
        console.error("Dashboard Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const currentDate = new Date();
  const hour = currentDate.getHours();

  const greeting =
    hour < 12
      ? "Good Morning"
      : hour < 17
      ? "Good Afternoon"
      : "Good Evening";

  const formattedDate = currentDate.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const totalEmployees = employees.length;

  const activeEmployees = employees.filter(
    (employee) => employee.employmentStatus === "Active"
  ).length;

  const today = new Date().toLocaleDateString("en-CA");

  const todayAttendance = attendance.filter(
    (item) => item.date === today
  );

  const presentCount = todayAttendance.filter(
    (item) => item.status === "Present"
  ).length;

  const absentCount = todayAttendance.filter(
    (item) => item.status === "Absent"
  ).length;

  const onLeaveCount = todayAttendance.filter(
    (item) => item.status === "On Leave"
  ).length;

  const attendanceRate =
    todayAttendance.length > 0
      ? ((presentCount / todayAttendance.length) * 100).toFixed(1)
      : "0.0";

  const attendanceData = [
    { name: "Present", value: presentCount },
    { name: "Absent", value: absentCount },
    { name: "On Leave", value: onLeaveCount },
  ];

  const departmentData = departments.map((department) => ({
    name: department.name,
    employees: employees.filter(
      (employee) => employee.department === department.name
    ).length,
  }));

  const stats = [
    {
      title: "Total Employees",
      value: loading ? "..." : totalEmployees,
      change: "Live Data",
      icon: Users,
    },
    {
      title: "Active Employees",
      value: loading ? "..." : activeEmployees,
      change: "Live Data",
      icon: UserCheck,
    },
    {
      title: "Departments",
      value: loading ? "..." : departments.length,
      change: "Live Data",
      icon: Building2,
    },
    {
      title: "Attendance Rate",
      value: loading ? "..." : `${attendanceRate}%`,
      change: "Today's Data",
      icon: CalendarCheck,
    },
  ];

  const activities = [
    ...employees.map((item) => ({
      id: `employee-${item._id}`,
      title: "Employee added",
      description: `${item.firstName} ${item.lastName || ""} joined ${item.department}`,
      date: item.createdAt,
      initials: `${item.firstName?.[0] || ""}${item.lastName?.[0] || ""}`,
      type: "employee",
    })),

    ...leaves.map((item) => ({
      id: `leave-${item._id}`,
      title: "Leave request submitted",
      description: `${item.name} requested ${item.days} days leave`,
      date: item.createdAt,
      initials: item.name
        ?.split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2),
      type: "leave",
    })),

    ...attendance.map((item) => ({
      id: `attendance-${item._id}`,
      title: "Attendance recorded",
      description: `${item.employeeName} — ${item.status}`,
      date: item.createdAt,
      initials: item.employeeName
        ?.split(" ")
        .map((part) => part[0])
        .join("")
        .slice(0, 2),
      type: "attendance",
    })),
  ]
    .filter((item) => item.date)
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 5);

  const getTimeAgo = (date) => {
    const minutes = Math.floor(
      (Date.now() - new Date(date).getTime()) / 60000
    );

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} minutes ago`;

    const hours = Math.floor(minutes / 60);

    if (hours < 24) return `${hours} hours ago`;

    return `${Math.floor(hours / 24)} days ago`;
  };

  return (
    <div className="dashboard">

      {/* DASHBOARD HEADER */}

      <header className="dashboard-header">
        <div>
          <p className="welcome-text">WELCOME BACK</p>

          <h1>
            {greeting}, {profileName || "Admin User"}!
          </h1>

          <div className="dashboard-brand">
            <h2>PEOPRISM</h2>

            <p className="dashboard-tagline">
              People First. Progress Always.
            </p>
          </div>

          <p className="subtitle">
            Here's what's happening with your workforce today.
          </p>
        </div>

        <div className="date-button">{formattedDate}</div>
      </header>

      {/* STATISTICS CARDS */}

      <section className="stats-grid">
        {stats.map((item, index) => {
          const Icon = item.icon;

          return (
            <div className="stat-card" key={index}>
              <div className="stat-top">
                <div className={`stat-icon icon-${index}`}>
                  <Icon size={22} />
                </div>

                <MoreHorizontal size={21} />
              </div>

              <p className="stat-title">{item.title}</p>

              <div className="stat-bottom">
                <h2>{item.value}</h2>

                <span className="stat-change">
                  <ArrowUpRight size={15} />
                  {item.change}
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {/* ANALYTICS SECTION */}

      <section className="dashboard-analytics">

        {/* WEEKLY ATTENDANCE */}

        <div className="content-card analytics-card weekly-card">
          <div className="card-heading">
            <div>
              <h3>Attendance Overview</h3>
              <p>Weekly employee attendance trend</p>
            </div>

            <TrendingUp size={21} />
          </div>

          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyAttendance}>
                <defs>
                  <linearGradient
                    id="attendanceGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#9847B5" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#9847B5" stopOpacity={0.02} />
                  </linearGradient>
                </defs>

                <CartesianGrid strokeDasharray="3 3" vertical={false} />

                <XAxis dataKey="day" axisLine={false} tickLine={false} />

                <YAxis
                  domain={[0, 100]}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />

                <Tooltip />

                <Area
                  type="monotone"
                  dataKey="attendance"
                  stroke="#9847B5"
                  strokeWidth={3}
                  fill="url(#attendanceGradient)"
                  name="Attendance"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* ATTENDANCE DONUT */}

        <div className="content-card analytics-card donut-card">
          <div className="card-heading">
            <div>
              <h3>Attendance Distribution</h3>
              <p>Today's workforce status</p>
            </div>

            <MoreHorizontal />
          </div>

          <div className="donut-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={attendanceData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {attendanceData.map((entry, index) => (
                    <Cell
                      key={entry.name}
                      fill={attendanceColors[index]}
                    />
                  ))}
                </Pie>

                <Tooltip />
              </PieChart>
            </ResponsiveContainer>

            <div className="donut-center">
              <h2>{todayAttendance.length}</h2>
              <p>Records</p>
            </div>
          </div>

          <div className="chart-legend">
            {attendanceData.map((item, index) => (
              <div className="legend-item" key={item.name}>
                <span
                  className="legend-dot"
                  style={{ background: attendanceColors[index] }}
                />

                <span>{item.name}</span>
                <strong>{item.value}</strong>
              </div>
            ))}
          </div>
        </div>

        {/* DEPARTMENT DISTRIBUTION */}

        <div className="content-card analytics-card department-card">
          <div className="card-heading">
            <div>
              <h3>Department Distribution</h3>
              <p>Employee strength by department</p>
            </div>

            <MoreHorizontal />
          </div>

          <div className="department-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={departmentData}
                layout="vertical"
                margin={{
                  top: 5,
                  right: 20,
                  left: 15,
                  bottom: 5,
                }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />

                <XAxis type="number" axisLine={false} tickLine={false} />

                <YAxis
                  type="category"
                  dataKey="name"
                  width={95}
                  axisLine={false}
                  tickLine={false}
                  fontSize={11}
                />

                <Tooltip />

                <Bar
                  dataKey="employees"
                  fill="#9847B5"
                  radius={[0, 8, 8, 0]}
                  barSize={18}
                  name="Employees"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </section>

      {/* RECENT ACTIVITIES */}

      <section className="dashboard-content">
        <div className="content-card activity-card">
          <div className="card-heading">
            <div>
              <h3>Recent Activities</h3>
              <p>Latest workforce updates</p>
            </div>

            <MoreHorizontal />
          </div>

          {activities.length === 0 ? (
            <p>No recent activities available.</p>
          ) : (
            activities.map((item, index) => (
              <div className="activity-item" key={item.id}>
                <div className={`activity-avatar avatar-${["one", "two", "three"][index % 3]}`}>
                  {item.initials || "NA"}
                </div>

                <div>
                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                  <small>{getTimeAgo(item.date)}</small>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

    </div>
  );
}

export default Dashboard;