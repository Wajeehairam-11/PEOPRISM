import { useEffect, useState } from "react";

import {
  Users,
  UserCheck,
  Building2,
  CalendarCheck,
  ArrowUpRight,
  MoreHorizontal,
  TrendingUp,
  Info,
  CalendarDays,
  Clock,
  ClipboardList,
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

import { useAuth } from "../context/AuthContext";
import { useGuestData } from "../context/GuestDataContext";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const attendanceColors = [
  "#075E63",
  "#00C9C8",
  "#20A486",
  "#8BE0D0",
];

const getDateKey = (date) => {
  if (!date) return "";

  if (/^\d{4}-\d{2}-\d{2}$/.test(String(date))) {
    return String(date);
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  return [
    parsed.getFullYear(),
    String(parsed.getMonth() + 1).padStart(2, "0"),
    String(parsed.getDate()).padStart(2, "0"),
  ].join("-");
};

const getToday = () => getDateKey(new Date());

const getEmployeeName = (employee) =>
  employee?.name ||
  `${employee?.firstName || ""} ${employee?.lastName || ""}`.trim() ||
  "Employee";

function Dashboard({ profileName }) {
  const {
    user,
    isGuest,
    guestView,
    isEmployee,
  } = useAuth();

  const {
    employees: guestEmployees,
    departments: guestDepartments,
    attendance: guestAttendance,
    leaves: guestLeaves,
    activities: guestActivities,
    weeklyAttendance: guestWeeklyAttendance,
  } = useGuestData();

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  const isGuestEmployeePreview =
    isGuest && guestView === "employee";

  const isPersonalView =
    isEmployee || isGuestEmployeePreview;

  // GUEST EMPLOYEE: E001 SAMPLE PROFILE
  const guestPersonalEmployee = guestEmployees.find(
    (employee) =>
      employee._id === "E001" ||
      employee.employeeId === "E001"
  );

  const personalEmployeeName = isGuestEmployeePreview
    ? getEmployeeName(guestPersonalEmployee)
    : user?.name || profileName || "Employee";

  const matchesPersonalEmployee = (record) => {
    if (!record) return false;

    if (isGuestEmployeePreview) {
      const employeeId =
        record.employeeId ||
        record.employee?._id ||
        record.employee;

      return (
        employeeId === "E001" ||
        record.employeeName?.toLowerCase() ===
          personalEmployeeName.toLowerCase() ||
        record.name?.toLowerCase() ===
          personalEmployeeName.toLowerCase()
      );
    }

    const userId = user?._id || user?.id;

    return (
      (userId &&
        (record.user === userId ||
          record.user?._id === userId ||
          record.employee?.user === userId ||
          record.employee?.user?._id === userId)) ||
      record.employeeName?.toLowerCase() ===
        user?.name?.toLowerCase() ||
      record.name?.toLowerCase() === user?.name?.toLowerCase()
    );
  };

  // FETCH DASHBOARD DATA
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        if (isGuest) {
          setEmployees(guestEmployees || []);
          setDepartments(guestDepartments || []);
          setAttendance(guestAttendance || []);
          setLeaves(guestLeaves || []);
          return;
        }

        const token = localStorage.getItem("peoprism_token");

        if (!token) {
          setEmployees([]);
          setDepartments([]);
          setAttendance([]);
          setLeaves([]);
          return;
        }

        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [
          employeeRes,
          departmentRes,
          attendanceRes,
          leaveRes,
        ] = await Promise.all([
          fetch(`${API_BASE}/employees`, { headers }),
          fetch(`${API_BASE}/departments`, { headers }),
          fetch(`${API_BASE}/attendance`, { headers }),
          fetch(`${API_BASE}/leaves`, { headers }),
        ]);

        const responses = [
          employeeRes,
          departmentRes,
          attendanceRes,
          leaveRes,
        ];

        const data = await Promise.all(
          responses.map((response) => response.json())
        );

        if (responses.some((response) => !response.ok)) {
          throw new Error("Unable to load dashboard data.");
        }

        setEmployees(Array.isArray(data[0]) ? data[0] : []);
        setDepartments(Array.isArray(data[1]) ? data[1] : []);
        setAttendance(Array.isArray(data[2]) ? data[2] : []);
        setLeaves(Array.isArray(data[3]) ? data[3] : []);

      } catch (error) {
        console.error("Dashboard Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [
    isGuest,
    user,
    guestEmployees,
    guestDepartments,
    guestAttendance,
    guestLeaves,
  ]);

  // SOURCE DATA
  const allEmployees = isGuest
    ? guestEmployees || []
    : employees;

  const allDepartments = isGuest
    ? guestDepartments || []
    : departments;

  const allAttendance = isGuest
    ? guestAttendance || []
    : attendance;

  const allLeaves = isGuest
    ? guestLeaves || []
    : leaves;

  // PERSONAL OR ORGANIZATION DATA
  const dashboardEmployees = isPersonalView
    ? allEmployees.filter((employee) => {
        if (isGuestEmployeePreview) {
          return (
            employee._id === "E001" ||
            employee.employeeId === "E001"
          );
        }

        return (
          employee.user === (user?._id || user?.id) ||
          employee.user?._id === (user?._id || user?.id) ||
          employee.email?.toLowerCase() ===
            user?.email?.toLowerCase()
        );
      })
    : allEmployees;

  const dashboardAttendance = isPersonalView
    ? allAttendance.filter(matchesPersonalEmployee)
    : allAttendance;

  const dashboardLeaves = isPersonalView
    ? allLeaves.filter(matchesPersonalEmployee)
    : allLeaves;

  const dashboardDepartments = isPersonalView
    ? allDepartments.filter((department) =>
        dashboardEmployees.some(
          (employee) =>
            String(employee.department || "").toLowerCase() ===
            String(department.name || "").toLowerCase()
        )
      )
    : allDepartments;

  // DATE AND GREETING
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

  const today = getToday();

  // EMPLOYEE STATISTICS
  const totalEmployees = dashboardEmployees.length;

  const activeEmployees = dashboardEmployees.filter(
    (employee) =>
      (employee.employmentStatus || employee.status) === "Active"
  ).length;

  // TODAY'S ATTENDANCE
  const todayAttendance = dashboardAttendance.filter(
    (item) => getDateKey(item.date) === today
  );

  const presentCount = todayAttendance.filter(
    (item) =>
      item.status === "Present" ||
      item.status === "Late"
  ).length;

  const absentCount = todayAttendance.filter(
    (item) => item.status === "Absent"
  ).length;

  const onLeaveCount = todayAttendance.filter(
    (item) =>
      item.status === "On Leave" ||
      item.status === "Leave"
  ).length;

  const lateCount = todayAttendance.filter(
    (item) => item.status === "Late"
  ).length;

  const attendanceRate =
    todayAttendance.length > 0
      ? (
          (presentCount / todayAttendance.length) *
          100
        ).toFixed(1)
      : "0.0";

  // LEAVE STATISTICS
  const pendingLeaves = dashboardLeaves.filter(
    (leave) => leave.status === "Pending"
  ).length;

  const approvedLeaves = dashboardLeaves.filter(
    (leave) => leave.status === "Approved"
  ).length;

  // ATTENDANCE CHART DATA
  const attendanceChartData = [
    { name: "Present", value: presentCount },
    { name: "Absent", value: absentCount },
    { name: "On Leave", value: onLeaveCount },
    { name: "Late", value: lateCount },
  ];

  // DEPARTMENT CHART DATA
  const departmentData = dashboardDepartments.map((department) => {
    const departmentName = String(
      department.name || department.departmentName || ""
    ).trim().toLowerCase();

    const employeeCount = dashboardEmployees.filter((employee) => {
      const employeeDepartment =
        typeof employee.department === "string"
          ? employee.department
          : employee.department?.name ||
            employee.departmentName ||
            "";

      return (
        String(employeeDepartment).trim().toLowerCase() ===
          departmentName ||
        employee.departmentId === department._id ||
        employee.department?._id === department._id
      );
    }).length;

    return {
      name: department.name || department.departmentName,
      employees: employeeCount,
    };
  });

  // STATISTICS CARDS
  const stats = isPersonalView
    ? [
        {
          title: "My Profile",
          value: loading ? "..." : totalEmployees,
          change: "Personal Record",
          icon: Users,
        },
        {
          title: "Present Today",
          value: loading ? "..." : presentCount,
          change: "Attendance",
          icon: UserCheck,
        },
        {
          title: "Leave Requests",
          value: loading ? "..." : dashboardLeaves.length,
          change: `${pendingLeaves} Pending`,
          icon: ClipboardList,
        },
        {
          title: "Attendance Rate",
          value: loading ? "..." : `${attendanceRate}%`,
          change: "Today's Data",
          icon: CalendarCheck,
        },
      ]
    : [
        {
          title: "Total Employees",
          value: loading ? "..." : totalEmployees,
          change: isGuest ? "Sample Data" : "Live Data",
          icon: Users,
        },
        {
          title: "Active Employees",
          value: loading ? "..." : activeEmployees,
          change: isGuest ? "Sample Data" : "Live Data",
          icon: UserCheck,
        },
        {
          title: "Departments",
          value: loading ? "..." : dashboardDepartments.length,
          change: isGuest ? "Sample Data" : "Live Data",
          icon: Building2,
        },
        {
          title: "Attendance Rate",
          value: loading ? "..." : `${attendanceRate}%`,
          change: isGuest ? "Sample Data" : "Today's Data",
          icon: CalendarCheck,
        },
      ];

  // TIME AGO
  const getTimeAgo = (date) => {
    if (!date) return "Recently";

    const timestamp = new Date(date).getTime();

    if (Number.isNaN(timestamp)) return "Recently";

    const minutes = Math.floor(
      (Date.now() - timestamp) / 60000
    );

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes} minutes ago`;

    const hours = Math.floor(minutes / 60);

    if (hours < 24) return `${hours} hours ago`;

    return `${Math.floor(hours / 24)} days ago`;
  };

  // RECENT ACTIVITIES
  const activities = isGuest
    ? (guestActivities || [])
        .filter((item) =>
          !isPersonalView ||
          matchesPersonalEmployee(item)
        )
        .map((item, index) => ({
          ...item,
          id: item._id || item.id || `guest-activity-${index}`,
          initials:
            item.initials ||
            item.description
              ?.split(" ")
              .filter((word) => /^[A-Z]/.test(word))
              .slice(0, 2)
              .map((word) => word[0])
              .join("") ||
            "PE",
          displayTime: item.time || getTimeAgo(item.date),
        }))
    : [
        ...dashboardEmployees.map((item) => {
          const name = getEmployeeName(item);

          return {
            id: `employee-${item._id}`,
            title: "Employee added",
            description: `${name} joined ${
              item.department || "the organization"
            }`,
            date: item.createdAt,
            initials: name
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2),
          };
        }),

        ...dashboardLeaves.map((item) => {
          const name = item.name || item.employeeName || "Employee";

          return {
            id: `leave-${item._id}`,
            title: "Leave request submitted",
            description: `${name} requested ${item.days} days leave`,
            date: item.createdAt,
            initials: name
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2),
          };
        }),

        ...dashboardAttendance.map((item) => ({
          id: `attendance-${item._id}`,
          title: "Attendance recorded",
          description: `${item.employeeName} — ${item.status}`,
          date: item.createdAt,
          initials: item.employeeName
            ?.split(" ")
            .map((part) => part[0])
            .join("")
            .slice(0, 2),
        })),
      ]
        .filter((item) => item.date)
        .sort(
          (a, b) => new Date(b.date) - new Date(a.date)
        )
        .slice(0, 5)
        .map((item) => ({
          ...item,
          displayTime: getTimeAgo(item.date),
        }));

  // WEEKLY ATTENDANCE
  const weeklyAttendance = (() => {
    if (
      isGuest &&
      !isPersonalView &&
      guestWeeklyAttendance?.length
    ) {
      return guestWeeklyAttendance;
    }

    const days = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();

      date.setDate(date.getDate() - i);

      const dateKey = getDateKey(date);

      const dayRecords = dashboardAttendance.filter(
        (item) => getDateKey(item.date) === dateKey
      );

      const present = dayRecords.filter(
        (item) =>
          item.status === "Present" ||
          item.status === "Late"
      ).length;

      const attendancePercentage =
        dayRecords.length > 0
          ? Math.round(
              (present / dayRecords.length) * 100
            )
          : 0;

      days.push({
        day: date.toLocaleDateString("en-US", {
          weekday: "short",
        }),
        attendance: attendancePercentage,
      });
    }

    return days;
  })();

  const hasWeeklyAttendance = weeklyAttendance.length > 0;
  const hasAttendanceData = todayAttendance.length > 0;

  const hasDepartmentData =
    departmentData.length > 0 &&
    totalEmployees > 0;

  return (
    <div className="dashboard">

      {/* GUEST MODE NOTICE */}

      {isGuest && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            padding: "15px 18px",
            marginBottom: "22px",
            background: "#E0F5F1",
            border: "1px solid #A8DDD2",
            borderRadius: "12px",
            color: "#075E63",
          }}
        >
          <Info size={21} />

          <div>
            <strong>Guest Demo Mode — Sample Data</strong>

            <p style={{ margin: "4px 0 0", fontSize: "13px" }}>
              {isGuestEmployeePreview
                ? "You are viewing a sample employee's personal workspace."
                : "You are exploring PEOPRISM using sample workforce data. No real employee records are displayed."}
            </p>
          </div>
        </div>
      )}

      {/* DASHBOARD HEADER */}

      <header className="dashboard-header">
        <div>
          <p className="welcome-text">
            {isGuest
              ? isGuestEmployeePreview
                ? "EMPLOYEE PREVIEW"
                : "WELCOME TO GUEST MODE"
              : isPersonalView
              ? "MY WORKSPACE"
              : "WELCOME BACK"}
          </p>

          <h1>
            {isGuestEmployeePreview
              ? `Welcome, ${personalEmployeeName}!`
              : isGuest
              ? "Welcome to Guest Mode!"
              : isPersonalView
              ? `${greeting}, ${user?.name || "Employee"}!`
              : `${greeting}, ${profileName || user?.name || "Admin User"}!`}
          </h1>

          <div className="dashboard-brand">
            <h2>PEOPRISM</h2>

            <p className="dashboard-tagline">
              People First. Progress Always.
            </p>
          </div>

          <p className="subtitle">
            {isGuestEmployeePreview
              ? "Your personal attendance and leave overview."
              : isGuest
              ? "Explore PEOPRISM and discover how workforce management works."
              : isPersonalView
              ? "Here's an overview of your work activity."
              : "Here's what's happening with your workforce today."}
          </p>
        </div>

        <div className="date-button">
          {formattedDate}
        </div>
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

      {/* PERSONAL EMPLOYEE DETAILS */}

      {isPersonalView && (
        <section
          className="content-card"
          style={{
            marginTop: "22px",
            padding: "22px",
          }}
        >
          <div className="card-heading">
            <div>
              <h3>My Work Profile</h3>
              <p>Your employee information</p>
            </div>

            <Users size={21} />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "18px",
              marginTop: "20px",
            }}
          >
            <div>
              <small>Employee Name</small>
              <h4>
                {personalEmployeeName}
              </h4>
            </div>

            <div>
              <small>Department</small>
              <h4>
                {dashboardEmployees[0]?.department || "Not assigned"}
              </h4>
            </div>

            <div>
              <small>Designation</small>
              <h4>
                {dashboardEmployees[0]?.designation ||
                  dashboardEmployees[0]?.role ||
                  "Employee"}
              </h4>
            </div>

            <div>
              <small>Employment Status</small>
              <h4>
                {dashboardEmployees[0]?.employmentStatus ||
                  dashboardEmployees[0]?.status ||
                  "Active"}
              </h4>
            </div>
          </div>
        </section>
      )}

      {/* ANALYTICS SECTION */}

      <section className="dashboard-analytics">

        {/* WEEKLY ATTENDANCE */}

        {hasWeeklyAttendance && (
          <div className="content-card analytics-card weekly-card">
            <div className="card-heading">
              <div>
                <h3>
                  {isPersonalView
                    ? "My Attendance Overview"
                    : "Attendance Overview"}
                </h3>

                <p>
                  Weekly attendance trend
                </p>
              </div>

              <TrendingUp size={21} />
            </div>

            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={weeklyAttendance}
                  margin={{
                    top: 10,
                    right: 10,
                    left: -15,
                    bottom: 0,
                  }}
                >
                  <defs>
                    <linearGradient
                      id="attendanceGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#00C9C8"
                        stopOpacity={0.35}
                      />

                      <stop
                        offset="100%"
                        stopColor="#00C9C8"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke="#D4EAE7"
                    strokeDasharray="4 4"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#71858A", fontSize: 12 }}
                    dy={10}
                  />

                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#71858A", fontSize: 11 }}
                    unit="%"
                  />

                  <Tooltip
                    contentStyle={{
                      background: "#FFFFFF",
                      border: "1px solid #D4EAE7",
                      borderRadius: "12px",
                      boxShadow:
                        "0 5px 20px rgba(7,94,99,0.10)",
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="attendance"
                    stroke="#075E63"
                    strokeWidth={3}
                    fill="url(#attendanceGradient)"
                    activeDot={{
                      r: 6,
                      fill: "#00C9C8",
                      stroke: "#FFFFFF",
                      strokeWidth: 2,
                    }}
                    name="Attendance"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ATTENDANCE DONUT */}

        {hasAttendanceData && (
          <div className="content-card analytics-card donut-card">
            <div className="card-heading">
              <div>
                <h3>
                  {isPersonalView
                    ? "My Attendance Status"
                    : "Attendance Distribution"}
                </h3>

                <p>Today's attendance summary</p>
              </div>

              <MoreHorizontal />
            </div>

            <div className="donut-container">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={attendanceChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  >
                    {attendanceChartData.map((entry, index) => (
                      <Cell
                        key={entry.name}
                        fill={attendanceColors[index]}
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    contentStyle={{
                      background: "#FFFFFF",
                      border: "1px solid #D4EAE7",
                      borderRadius: "12px",
                      boxShadow:
                        "0 5px 20px rgba(7,94,99,0.10)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className="donut-center">
                <h2>{todayAttendance.length}</h2>
                <p>Records</p>
              </div>
            </div>

            <div className="chart-legend">
              {attendanceChartData.map((item, index) => (
                <div className="legend-item" key={item.name}>
                  <span
                    className="legend-dot"
                    style={{
                      background: attendanceColors[index],
                    }}
                  />

                  <span>{item.name}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DEPARTMENT DISTRIBUTION */}

        {!isPersonalView && hasDepartmentData && (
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
                  <CartesianGrid
                    stroke="#D4EAE7"
                    strokeDasharray="4 4"
                    horizontal={false}
                  />

                  <XAxis
                    type="number"
                    domain={[0, "dataMax + 1"]}
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#71858A", fontSize: 11 }}
                  />

                  <YAxis
                    type="category"
                    dataKey="name"
                    width={95}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#71858A", fontSize: 11 }}
                  />

                  <Tooltip
                    contentStyle={{
                      background: "#FFFFFF",
                      border: "1px solid #D4EAE7",
                      borderRadius: "12px",
                      boxShadow:
                        "0 5px 20px rgba(7,94,99,0.10)",
                    }}
                  />

                  <Bar
                    dataKey="employees"
                    fill="#00C9C8"
                    radius={[0, 10, 10, 0]}
                    barSize={20}
                    name="Employees"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </section>

      {/* EMPTY STATE */}

      {!loading &&
        !isGuest &&
        (totalEmployees === 0 || todayAttendance.length === 0) && (
          <div
            style={{
              marginTop: "20px",
              padding: "18px 20px",
              background: "#FFFFFF",
              border: "1px solid #D4EAE7",
              borderRadius: "12px",
              color: "#71858A",
              fontSize: "14px",
            }}
          >
            {totalEmployees === 0 && (
              <p style={{ margin: "0 0 8px" }}>
                {isPersonalView
                  ? "Your employee profile could not be found."
                  : "No employees added yet. Add employees to see workforce insights."}
              </p>
            )}

            {todayAttendance.length === 0 && (
              <p style={{ margin: 0 }}>
                No attendance data available for today.
                Attendance insights will appear here once records are added.
              </p>
            )}
          </div>
        )}

      {/* RECENT ACTIVITIES */}

      <section className="dashboard-content">
        <div className="content-card activity-card">
          <div className="card-heading">
            <div>
              <h3>
                {isPersonalView
                  ? "My Recent Activities"
                  : "Recent Activities"}
              </h3>

              <p>
                {isPersonalView
                  ? "Your latest work updates"
                  : "Latest workforce updates"}
              </p>
            </div>

            <MoreHorizontal />
          </div>

          {loading ? (
            <p>Loading recent activities...</p>
          ) : activities.length === 0 ? (
            <p>No recent activities available.</p>
          ) : (
            activities.slice(0, 5).map((item, index) => (
              <div className="activity-item" key={item.id}>
                <div
                  className={`activity-avatar avatar-${
                    ["one", "two", "three"][index % 3]
                  }`}
                >
                  {item.initials || "NA"}
                </div>

                <div>
                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                  <small>{item.displayTime}</small>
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