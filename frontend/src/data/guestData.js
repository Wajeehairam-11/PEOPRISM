// PEOPRISM - GUEST MODE DUMMY DATA

export const guestDepartments = [
  { _id: "D001", name: "Engineering", description: "Software development and technology" },
  { _id: "D002", name: "Human Resources", description: "People and employee management" },
  { _id: "D003", name: "UI/UX Design", description: "Product and user experience design" },
  { _id: "D004", name: "Marketing", description: "Branding and marketing strategies" },
  { _id: "D005", name: "Finance", description: "Financial planning and accounting" },
  { _id: "D006", name: "Sales", description: "Business development and sales" },
  { _id: "D007", name: "Operations", description: "Business operations and management" },
  { _id: "D008", name: "Customer Support", description: "Customer service and assistance" },
];

export const guestEmployees = [
  { _id: "E001", name: "Aarav Sharma", email: "aarav@example.com", role: "Software Developer", department: "Engineering", salary: 65000, status: "Active" },
  { _id: "E002", name: "Ananya Reddy", email: "ananya@example.com", role: "Senior Developer", department: "Engineering", salary: 85000, status: "Active" },
  { _id: "E003", name: "Rahul Verma", email: "rahul@example.com", role: "Backend Developer", department: "Engineering", salary: 70000, status: "Active" },
  { _id: "E004", name: "Sana Khan", email: "sana@example.com", role: "HR Manager", department: "Human Resources", salary: 75000, status: "Active" },
  { _id: "E005", name: "Priya Nair", email: "priya@example.com", role: "HR Executive", department: "Human Resources", salary: 45000, status: "Active" },
  { _id: "E006", name: "Meera Kapoor", email: "meera@example.com", role: "UI Designer", department: "UI/UX Design", salary: 60000, status: "Active" },
  { _id: "E007", name: "Arjun Mehta", email: "arjun@example.com", role: "UX Designer", department: "UI/UX Design", salary: 62000, status: "Active" },
  { _id: "E008", name: "Zoya Ahmed", email: "zoya@example.com", role: "Marketing Executive", department: "Marketing", salary: 42000, status: "Active" },
  { _id: "E009", name: "Rohan Das", email: "rohan@example.com", role: "Marketing Manager", department: "Marketing", salary: 78000, status: "Active" },
  { _id: "E010", name: "Kavya Rao", email: "kavya@example.com", role: "Accountant", department: "Finance", salary: 50000, status: "Active" },
  { _id: "E011", name: "Aditya Singh", email: "aditya@example.com", role: "Sales Executive", department: "Sales", salary: 40000, status: "Active" },
  { _id: "E012", name: "Neha Patel", email: "neha@example.com", role: "Operations Manager", department: "Operations", salary: 72000, status: "Active" },
  { _id: "E013", name: "Ishaan Gupta", email: "ishaan@example.com", role: "Support Specialist", department: "Customer Support", salary: 38000, status: "Active" },
  { _id: "E014", name: "Aisha Khan", email: "aisha@example.com", role: "Support Executive", department: "Customer Support", salary: 35000, status: "Active" },
  { _id: "E015", name: "Vikram Joshi", email: "vikram@example.com", role: "Sales Manager", department: "Sales", salary: 80000, status: "Active" },
];

// GUEST ATTENDANCE DATA

export const guestAttendance = [
  { _id: "A001", employeeId: "E001", employeeName: "Aarav Sharma", date: "2026-12-16", checkIn: "09:05 AM", checkOut: "06:00 PM", status: "Present" },
  { _id: "A002", employeeId: "E002", employeeName: "Ananya Reddy", date: "2026-12-16", checkIn: "09:15 AM", checkOut: "06:10 PM", status: "Present" },
  { _id: "A003", employeeId: "E003", employeeName: "Rahul Verma", date: "2026-12-16", checkIn: "09:45 AM", checkOut: "06:00 PM", status: "Late" },
  { _id: "A004", employeeId: "E004", employeeName: "Sana Khan", date: "2026-12-16", checkIn: "09:00 AM", checkOut: "06:00 PM", status: "Present" },
  { _id: "A005", employeeId: "E005", employeeName: "Priya Nair", date: "2026-12-16", checkIn: "-", checkOut: "-", status: "On Leave" },
  { _id: "A006", employeeId: "E006", employeeName: "Meera Kapoor", date: "2026-12-16", checkIn: "09:10 AM", checkOut: "-", status: "Present" },
  { _id: "A007", employeeId: "E007", employeeName: "Arjun Mehta", date: "2026-12-16", checkIn: "-", checkOut: "-", status: "Absent" },
  { _id: "A008", employeeId: "E008", employeeName: "Zoya Ahmed", date: "2026-12-16", checkIn: "09:20 AM", checkOut: "-", status: "Present" },
];


// GUEST LEAVE DATA

export const guestLeaves = [
  { _id: "L001", employeeId: "E005", employeeName: "Priya Nair", department: "Human Resources", leaveType: "Casual Leave", startDate: "2026-12-16", endDate: "2026-12-17", days: 2, reason: "Personal work", status: "Approved" },
  { _id: "L002", employeeId: "E003", employeeName: "Rahul Verma", department: "Engineering", leaveType: "Sick Leave", startDate: "2026-12-18", endDate: "2026-12-18", days: 1, reason: "Not feeling well", status: "Pending" },
  { _id: "L003", employeeId: "E009", employeeName: "Rohan Das", department: "Marketing", leaveType: "Annual Leave", startDate: "2026-12-20", endDate: "2026-12-22", days: 3, reason: "Family vacation", status: "Approved" },
  { _id: "L004", employeeId: "E011", employeeName: "Aditya Singh", department: "Sales", leaveType: "Casual Leave", startDate: "2026-12-19", endDate: "2026-12-19", days: 1, reason: "Personal work", status: "Rejected" },
  { _id: "L005", employeeId: "E014", employeeName: "Aisha Khan", department: "Customer Support", leaveType: "Sick Leave", startDate: "2026-12-21", endDate: "2026-12-22", days: 2, reason: "Medical rest", status: "Pending" },
];


// GUEST PERFORMANCE DATA

export const guestPerformance = [
  { _id: "P001", employeeId: "E001", employeeName: "Aarav Sharma", department: "Engineering", rating: 4.5, goals: "Excellent", reviewPeriod: "Q4 2026", feedback: "Strong technical performance" },
  { _id: "P002", employeeId: "E002", employeeName: "Ananya Reddy", department: "Engineering", rating: 4.8, goals: "Outstanding", reviewPeriod: "Q4 2026", feedback: "Consistently exceeds expectations" },
  { _id: "P003", employeeId: "E004", employeeName: "Sana Khan", department: "Human Resources", rating: 4.6, goals: "Excellent", reviewPeriod: "Q4 2026", feedback: "Great employee engagement" },
  { _id: "P004", employeeId: "E006", employeeName: "Meera Kapoor", department: "UI/UX Design", rating: 4.2, goals: "Good", reviewPeriod: "Q4 2026", feedback: "Creative and user-focused designs" },
  { _id: "P005", employeeId: "E009", employeeName: "Rohan Das", department: "Marketing", rating: 4.0, goals: "Good", reviewPeriod: "Q4 2026", feedback: "Good campaign management" },
  { _id: "P006", employeeId: "E012", employeeName: "Neha Patel", department: "Operations", rating: 4.7, goals: "Outstanding", reviewPeriod: "Q4 2026", feedback: "Excellent operational leadership" },
];

// GUEST DASHBOARD DATA

export const guestDashboard = {
  totalEmployees: 15,
  activeEmployees: 15,
  totalDepartments: 8,
  attendanceRate: 87.5,
  presentToday: 5,
  absentToday: 1,
  onLeaveToday: 1,
  lateToday: 1,
};

// GUEST RECENT ACTIVITIES

export const guestActivities = [
  {
    _id: "R001",
    title: "New employee joined",
    description: "Aarav Sharma joined Engineering",
    time: "Today, 09:00 AM",
    type: "employee",
  },
  {
    _id: "R002",
    title: "Leave approved",
    description: "Priya Nair's leave request was approved",
    time: "Today, 10:30 AM",
    type: "leave",
  },
  {
    _id: "R003",
    title: "Attendance marked",
    description: "Ananya Reddy checked in",
    time: "Today, 09:15 AM",
    type: "attendance",
  },
  {
    _id: "R004",
    title: "Performance review completed",
    description: "Neha Patel received a 4.7 rating",
    time: "Yesterday",
    type: "performance",
  },
  {
    _id: "R005",
    title: "New department added",
    description: "Customer Support department created",
    time: "Yesterday",
    type: "department",
  },
];

// GUEST WEEKLY ATTENDANCE

export const guestWeeklyAttendance = [
  { day: "Mon", attendance: 88 },
  { day: "Tue", attendance: 92 },
  { day: "Wed", attendance: 85 },
  { day: "Thu", attendance: 96 },
  { day: "Fri", attendance: 94 },
  { day: "Sat", attendance: 89 },
  { day: "Sun", attendance: 95 },
];