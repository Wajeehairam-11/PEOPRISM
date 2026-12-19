import { useEffect, useMemo, useState, useCallback } from "react";

import {
  Wallet,
  IndianRupee,
  Clock,
  CheckCircle,
  Plus,
  Search,
  Download,
  X,
  RefreshCw,
  FileText,
  Trash2,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const MONTHS = [
  "January", "February", "March", "April",
  "May", "June", "July", "August",
  "September", "October", "November", "December",
];

const currency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const escapeHTML = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[character];
  });

function Payroll() {
  const { role, isGuest } = useAuth();

  const isAdmin = role === "Admin";
  const isManager = role === "Manager";
  const isEmployee = role === "Employee";

  const canManage = isAdmin && !isGuest;

  const [payrolls, setPayrolls] = useState([]);
  const [employees, setEmployees] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterMonth, setFilterMonth] = useState("All");
  const [filterYear, setFilterYear] = useState("All");

  const [showForm, setShowForm] = useState(false);

  const currentDate = new Date();

  const initialForm = {
    employeeId: "",
    month: currentDate.getMonth() + 1,
    year: currentDate.getFullYear(),
    basicSalary: "",
    allowances: 0,
    deductions: 0,
    notes: "",
  };

  const [form, setForm] = useState(initialForm);

  const token = localStorage.getItem("peoprism_token");

  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  // --------------------------------------------------
  // API HELPER
  // --------------------------------------------------

  const apiRequest = async (url, options = {}) => {
    const response = await fetch(`${API_BASE}${url}`, {
      ...options,
      headers: {
        ...headers,
        ...(options.headers || {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.message || "Something went wrong. Please try again."
      );
    }

    return data;
  };

  // --------------------------------------------------
  // LOAD PAYROLL
  // --------------------------------------------------

  const loadPayroll = useCallback(async () => {
    if (isGuest) {
      setPayrolls([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/payroll");

      setPayrolls(
        Array.isArray(data)
          ? data
          : Array.isArray(data.payrolls)
          ? data.payrolls
          : []
      );
    } catch (err) {
      console.error("Payroll loading error:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isGuest, token]);

  // --------------------------------------------------
  // LOAD EMPLOYEES
  // --------------------------------------------------

  const loadEmployees = useCallback(async () => {
    if (!canManage) return;

    try {
      const data = await apiRequest("/employees");

      setEmployees(
        Array.isArray(data)
          ? data
          : Array.isArray(data.employees)
          ? data.employees
          : []
      );
    } catch (err) {
      console.error("Employee loading error:", err);
      setError(err.message);
    }
  }, [canManage, token]);

  // --------------------------------------------------
  // INITIAL LOAD
  // --------------------------------------------------

  useEffect(() => {
    if (isGuest) {
      setLoading(false);
      setPayrolls([]);
      return;
    }

    loadPayroll();

    if (canManage) {
      loadEmployees();
    }
  }, [isGuest, canManage, loadPayroll, loadEmployees]);

  // --------------------------------------------------
  // FILTERED PAYROLLS
  // --------------------------------------------------

  const filteredPayrolls = useMemo(() => {
    return payrolls.filter((item) => {
      const employee = item.employee || {};

      const name =
        `${employee.firstName || ""} ${employee.lastName || ""}`
          .toLowerCase();

      const employeeCode = String(
        employee.employeeId || ""
      ).toLowerCase();

      const searchValue = search.toLowerCase();

      const matchesSearch =
        name.includes(searchValue) ||
        employeeCode.includes(searchValue);

      const matchesStatus =
        filterStatus === "All" ||
        item.paymentStatus === filterStatus;

      const matchesMonth =
        filterMonth === "All" ||
        Number(item.month) === Number(filterMonth);

      const matchesYear =
        filterYear === "All" ||
        Number(item.year) === Number(filterYear);

      return (
        matchesSearch &&
        matchesStatus &&
        matchesMonth &&
        matchesYear
      );
    });
  }, [
    payrolls,
    search,
    filterStatus,
    filterMonth,
    filterYear,
  ]);

  // --------------------------------------------------
  // STATISTICS
  // --------------------------------------------------

  const totalPayroll = payrolls.reduce(
    (sum, item) => sum + Number(item.netSalary || 0),
    0
  );

  const paidPayrolls = payrolls.filter(
    (item) => item.paymentStatus === "Paid"
  );

  const pendingPayrolls = payrolls.filter(
    (item) => item.paymentStatus === "Pending"
  );

  const paidAmount = paidPayrolls.reduce(
    (sum, item) => sum + Number(item.netSalary || 0),
    0
  );

  const pendingAmount = pendingPayrolls.reduce(
    (sum, item) => sum + Number(item.netSalary || 0),
    0
  );

  const years = [
    ...new Set(payrolls.map((item) => item.year)),
  ].sort((a, b) => b - a);

  // --------------------------------------------------
  // FORM CHANGE
  // --------------------------------------------------

  const handleFormChange = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // --------------------------------------------------
  // CREATE PAYROLL
  // --------------------------------------------------

  const handleCreate = async (event) => {
    event.preventDefault();

    if (!form.employeeId) {
      setError("Please select an employee.");
      return;
    }

    const basic = Number(form.basicSalary);
    const allowances = Number(form.allowances);
    const deductions = Number(form.deductions);

    if (
      !Number.isFinite(basic) ||
      !Number.isFinite(allowances) ||
      !Number.isFinite(deductions) ||
      basic < 0 ||
      allowances < 0 ||
      deductions < 0
    ) {
      setError("Please enter valid salary values.");
      return;
    }

    if (basic + allowances - deductions < 0) {
      setError("Deductions cannot exceed total salary.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiRequest("/payroll", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          month: Number(form.month),
          year: Number(form.year),
          basicSalary: basic,
          allowances,
          deductions,
        }),
      });

      setShowForm(false);

      setForm({
        ...initialForm,
        month: currentDate.getMonth() + 1,
        year: currentDate.getFullYear(),
      });

      setSuccess("Payroll created successfully!");

      await loadPayroll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // UPDATE PAYMENT STATUS
  // --------------------------------------------------

  const updateStatus = async (id, status) => {
    try {
      setUpdatingId(id);
      setError("");
      setSuccess("");

      await apiRequest(`/payroll/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          paymentStatus: status,
        }),
      });

      setSuccess(
        `Payment status updated to ${status} successfully.`
      );

      await loadPayroll();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  // --------------------------------------------------
  // DELETE PAYROLL
  // --------------------------------------------------

  const deletePayroll = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this payroll record?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");
      setSuccess("");

      await apiRequest(`/payroll/${id}`, {
        method: "DELETE",
      });

      setSuccess("Payroll deleted successfully.");

      await loadPayroll();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  // --------------------------------------------------
  // DOWNLOAD PAYSLIP
  // --------------------------------------------------

  const downloadPayslip = (item) => {
    const employee = item.employee || {};

    const name = escapeHTML(
      `${employee.firstName || ""} ${employee.lastName || ""}`.trim()
    );

    const employeeCode = escapeHTML(
      employee.employeeId || "-"
    );

    const department = escapeHTML(
      employee.department || "-"
    );

    const designation = escapeHTML(
      employee.designation || "-"
    );

    const monthName = MONTHS[item.month - 1] || "-";

    const paymentDate = item.paymentDate
      ? new Date(item.paymentDate).toLocaleDateString("en-IN")
      : "-";

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>PEOPRISM Payslip</title>
        <meta charset="UTF-8">

        <style>
          * {
            box-sizing: border-box;
          }

          body {
            font-family: Arial, sans-serif;
            padding: 35px;
            color: #263b3b;
            background: #ffffff;
          }

          .header {
            border-bottom: 3px solid #075E63;
            padding-bottom: 15px;
            margin-bottom: 25px;
          }

          h1 {
            color: #075E63;
            margin-bottom: 5px;
          }

          .subtitle {
            color: #6b8581;
          }

          .details {
            line-height: 1.9;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 25px;
          }

          td {
            padding: 13px;
            border-bottom: 1px solid #ddd;
          }

          td:last-child {
            text-align: right;
          }

          .total {
            font-size: 20px;
            font-weight: bold;
            color: #075E63;
          }

          .status {
            margin-top: 25px;
            padding: 15px;
            background: #eff8f6;
            border-radius: 8px;
          }

          .footer {
            margin-top: 40px;
            color: #777;
            font-size: 12px;
            text-align: center;
          }

          @media print {
            body {
              padding: 20px;
            }
          }
        </style>
      </head>

      <body>
        <div class="header">
          <h1>PEOPRISM</h1>

          <p class="subtitle">
            People First. Progress Always.
          </p>

          <h2>Salary Payslip</h2>
        </div>

        <div class="details">
          <p><b>Employee:</b> ${name}</p>
          <p><b>Employee ID:</b> ${employeeCode}</p>
          <p><b>Department:</b> ${department}</p>
          <p><b>Designation:</b> ${designation}</p>

          <p>
            <b>Salary Month:</b>
            ${monthName} ${item.year}
          </p>
        </div>

        <table>
          <tr>
            <td>Basic Salary</td>
            <td>${currency(item.basicSalary)}</td>
          </tr>

          <tr>
            <td>Allowances</td>
            <td>${currency(item.allowances)}</td>
          </tr>

          <tr>
            <td>Deductions</td>
            <td>${currency(item.deductions)}</td>
          </tr>

          <tr class="total">
            <td>Net Salary</td>
            <td>${currency(item.netSalary)}</td>
          </tr>
        </table>

        <div class="status">
          <p>
            <b>Payment Status:</b>
            ${escapeHTML(item.paymentStatus)}
          </p>

          <p>
            <b>Payment Date:</b>
            ${paymentDate}
          </p>
        </div>

        <div class="footer">
          This payslip was generated through PEOPRISM.
        </div>

        <script>
          window.onload = () => {
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      setError(
        "Please allow pop-ups to download the payslip."
      );
      return;
    }

    printWindow.document.write(html);
    printWindow.document.close();
  };

  // --------------------------------------------------
  // STYLES
  // --------------------------------------------------

  const styles = {
    card: {
      background: "#fff",
      border: "1px solid #e3eeeb",
      borderRadius: "14px",
      padding: "20px",
      boxShadow: "0 3px 12px rgba(7,94,99,0.04)",
      minWidth: 0,
      boxSizing: "border-box",
    },

    input: {
      width: "100%",
      minWidth: 0,
      padding: "11px 12px",
      border: "1px solid #d7e5e2",
      borderRadius: "8px",
      outlineColor: "#00a9a6",
      boxSizing: "border-box",
      fontSize: "14px",
      background: "#fff",
    },

    button: {
      background: "#075E63",
      color: "#fff",
      border: "none",
      borderRadius: "9px",
      padding: "11px 15px",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
      cursor: "pointer",
      fontWeight: 600,
      whiteSpace: "nowrap",
      boxSizing: "border-box",
    },

    label: {
      display: "block",
      fontSize: "13px",
      fontWeight: 600,
      color: "#385b57",
      marginBottom: "7px",
    },
  };

  // --------------------------------------------------
  // TABLE STYLES
  // --------------------------------------------------

  const headerStyle = {
    padding: "15px 14px",
    textAlign: "left",
    color: "#075E63",
    fontSize: 12,
    fontWeight: 700,
    whiteSpace: "nowrap",
    borderBottom: "1px solid #dcebe7",
  };

  const cellStyle = {
    padding: "17px 14px",
    color: "#405d59",
    fontSize: 12,
    whiteSpace: "nowrap",
    borderBottom: "1px solid #edf2f0",
    verticalAlign: "middle",
  };

  const actionButtonStyle = (background, color) => ({
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    background,
    color,
    border: "none",
    borderRadius: 7,
    padding: 9,
    cursor: "pointer",
    flexShrink: 0,
  });

  // --------------------------------------------------
  // GUEST VIEW
  // --------------------------------------------------

  if (isGuest) {
    return (
      <div className="page-container">
        <div className="page-header">
          <h1>Payroll</h1>
          <p>Salary and payment management.</p>
        </div>

        <div style={styles.card}>
          <Wallet size={35} color="#075E63" />

          <h3>Payroll Demo</h3>

          <p style={{ color: "#718581" }}>
            Payroll information is available to registered
            users only. Please sign in to view salary
            details and payment history.
          </p>
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <div className="page-container payroll-page">



      {/* PAGE HEADER */}

      <div className="payroll-header">
        <div className="payroll-heading">
          <h1>
            {isEmployee
              ? "My Payroll"
              : isManager
              ? "Team Payroll"
              : "Payroll Management"}
          </h1>

          <p>
            {isEmployee
              ? "View your salary details and payment history."
              : isManager
              ? "View payroll information for your department."
              : "Manage employee salaries and monthly payments."}
          </p>
        </div>

        <div className="payroll-header-actions">
          <button
            type="button"
            onClick={loadPayroll}
            disabled={loading}
            style={{
              ...styles.button,
              background: "#e8f5f2",
              color: "#075E63",
              border: "1px solid #d5eae5",
              opacity: loading ? 0.65 : 1,
            }}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          {canManage && (
            <button
              type="button"
              onClick={() => {
                setError("");
                setSuccess("");
                setShowForm(true);
              }}
              style={{
                ...styles.button,
                background: "#075E63",
                boxShadow: "0 3px 8px rgba(7,94,99,0.15)",
              }}
            >
              <Plus size={18} />
              Create Payroll
            </button>
          )}
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div
          style={{
            background: "#fff0f0",
            color: "#b42318",
            padding: 13,
            borderRadius: 9,
            marginBottom: 18,
            display: "flex",
            alignItems: "center",
            gap: 9,
          }}
        >
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {success && (
        <div
          style={{
            background: "#e7f8ef",
            color: "#16804a",
            padding: 13,
            borderRadius: 9,
            marginBottom: 18,
            display: "flex",
            alignItems: "center",
            gap: 9,
          }}
        >
          <CheckCircle size={18} />
          {success}
        </div>
      )}

      {/* STATISTICS */}

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 16,
          marginBottom: 24,
          width: "100%",
        }}
      >
        <div
          className="payroll-stat-card"
          style={styles.card}
        >
          <Wallet color="#075E63" size={25} />

          <p>Total Payroll</p>

          <h2>{currency(totalPayroll)}</h2>
        </div>

        <div
          className="payroll-stat-card"
          style={styles.card}
        >
          <CheckCircle color="#20a486" size={25} />

          <p>Paid Amount</p>

          <h2>{currency(paidAmount)}</h2>
        </div>

        <div
          className="payroll-stat-card"
          style={styles.card}
        >
          <Clock color="#d28a35" size={25} />

          <p>Pending Amount</p>

          <h2>{currency(pendingAmount)}</h2>
        </div>

        <div
          className="payroll-stat-card"
          style={styles.card}
        >
          <IndianRupee color="#00a9a6" size={25} />

          <p>Payroll Records</p>

          <h2>{payrolls.length}</h2>
        </div>
      </div>

      {/* FILTERS */}

      <div
        style={{
          ...styles.card,
          marginBottom: 20,
          padding: 17,
        }}
      >
        <div className="payroll-filter-row">

          <div
            className="payroll-filter-search"
            style={{
              position: "relative",
              minWidth: 0,
            }}
          >
            <Search
              size={18}
              style={{
                position: "absolute",
                left: 12,
                top: 12,
                color: "#7b9290",
                pointerEvents: "none",
              }}
            />

            <input
              style={{
                ...styles.input,
                paddingLeft: 38,
              }}
              placeholder={
                isEmployee
                  ? "Search payroll..."
                  : "Search employee..."
              }
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            style={styles.input}
            value={filterStatus}
            onChange={(e) =>
              setFilterStatus(e.target.value)
            }
          >
            <option value="All">All Payments</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
          </select>

          <select
            style={styles.input}
            value={filterMonth}
            onChange={(e) =>
              setFilterMonth(e.target.value)
            }
          >
            <option value="All">All Months</option>

            {MONTHS.map((month, index) => (
              <option key={month} value={index + 1}>
                {month}
              </option>
            ))}
          </select>

          <select
            style={styles.input}
            value={filterYear}
            onChange={(e) =>
              setFilterYear(e.target.value)
            }
          >
            <option value="All">All Years</option>

            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

        </div>
      </div>

      {/* PAYROLL TABLE */}

      <div
        className="payroll-records-card"
        style={{
          ...styles.card,
          padding: 22,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 20,
          }}
        >
          <div>
            <h2
              style={{
                margin: 0,
                color: "#173f3d",
                fontSize: 21,
              }}
            >
              Salary Records
            </h2>

            <p
              style={{
                margin: "6px 0 0",
                color: "#718581",
                fontSize: 13,
              }}
            >
              Monthly salary and payment history
            </p>
          </div>

          <span
            style={{
              background: "#e8f5f2",
              color: "#075E63",
              padding: "8px 13px",
              borderRadius: 20,
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {filteredPayrolls.length} Records
          </span>
        </div>

        {loading ? (
          <div
            style={{
              padding: 40,
              textAlign: "center",
              color: "#718581",
            }}
          >
            <RefreshCw size={25} />
            <p>Loading payroll records...</p>
          </div>
        ) : filteredPayrolls.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: 40,
            }}
          >
            <FileText
              size={40}
              color="#8aadaa"
              style={{ marginBottom: 10 }}
            />

            <h3>No Payroll Records Found</h3>

            <p style={{ color: "#718581" }}>
              Payroll records will appear here once created.
            </p>
          </div>
        ) : (
          <div className="payroll-table-scroll">
            <table>
              <thead>
                <tr style={{ background: "#edf7f4" }}>
                  {!isEmployee && (
                    <th style={headerStyle}>
                      Employee
                    </th>
                  )}

                  <th style={headerStyle}>Month</th>
                  <th style={headerStyle}>Basic Salary</th>
                  <th style={headerStyle}>Allowances</th>
                  <th style={headerStyle}>Deductions</th>
                  <th style={headerStyle}>Net Salary</th>
                  <th style={headerStyle}>Status</th>

                  <th
                    style={{
                      ...headerStyle,
                      textAlign: "center",
                    }}
                  >
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {filteredPayrolls.map((item) => {
                  const employee = item.employee || {};

                  return (
                    <tr key={item._id}>
                      {!isEmployee && (
                        <td style={cellStyle}>
                          <div
                            style={{
                              minWidth: 145,
                              display: "flex",
                              flexDirection: "column",
                              gap: 5,
                            }}
                          >
                            <strong
                              style={{
                                color: "#244744",
                                fontSize: 13,
                              }}
                            >
                              {employee.firstName}{" "}
                              {employee.lastName}
                            </strong>

                            <span
                              style={{
                                color: "#899b97",
                                fontSize: 11,
                              }}
                            >
                              ID: {employee.employeeId || "-"}
                            </span>
                          </div>
                        </td>
                      )}

                      <td style={cellStyle}>
                        <span style={{ fontWeight: 600 }}>
                          {MONTHS[item.month - 1]} {item.year}
                        </span>
                      </td>

                      <td style={cellStyle}>
                        {currency(item.basicSalary)}
                      </td>

                      <td style={cellStyle}>
                        {currency(item.allowances)}
                      </td>

                      <td style={cellStyle}>
                        {currency(item.deductions)}
                      </td>

                      <td
                        style={{
                          ...cellStyle,
                          fontWeight: 700,
                          color: "#075E63",
                        }}
                      >
                        {currency(item.netSalary)}
                      </td>

                      <td style={cellStyle}>
                        <span
                          style={{
                            display: "inline-block",
                            background:
                              item.paymentStatus === "Paid"
                                ? "#e5f7ed"
                                : "#fff3df",
                            color:
                              item.paymentStatus === "Paid"
                                ? "#16804a"
                                : "#a66a12",
                            padding: "7px 12px",
                            borderRadius: 20,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          {item.paymentStatus}
                        </span>
                      </td>

                      <td
                        style={{
                          ...cellStyle,
                          textAlign: "center",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "center",
                            alignItems: "center",
                            gap: 8,
                            minWidth: canManage ? 175 : 55,
                          }}
                        >
                          <button
                            type="button"
                            title="Download Payslip"
                            onClick={() =>
                              downloadPayslip(item)
                            }
                            style={actionButtonStyle(
                              "#e8f5f2",
                              "#075E63"
                            )}
                          >
                            <Download size={16} />
                          </button>

                          {canManage && (
                            <>
                              <button
                                type="button"
                                disabled={
                                  updatingId === item._id ||
                                  deletingId === item._id
                                }
                                onClick={() =>
                                  updateStatus(
                                    item._id,
                                    item.paymentStatus === "Paid"
                                      ? "Pending"
                                      : "Paid"
                                  )
                                }
                                style={{
                                  ...actionButtonStyle(
                                    "#e8f5f2",
                                    "#075E63"
                                  ),
                                  padding: "8px 11px",
                                  fontSize: 11,
                                  fontWeight: 700,
                                  whiteSpace: "nowrap",
                                  opacity:
                                    updatingId === item._id
                                      ? 0.6
                                      : 1,
                                }}
                              >
                                {updatingId === item._id
                                  ? "Updating..."
                                  : item.paymentStatus === "Paid"
                                  ? "Mark Pending"
                                  : "Mark Paid"}
                              </button>

                              <button
                                type="button"
                                disabled={
                                  deletingId === item._id
                                }
                                title="Delete Payroll"
                                onClick={() =>
                                  deletePayroll(item._id)
                                }
                                style={actionButtonStyle(
                                  "#fff0f0",
                                  "#bd3434"
                                )}
                              >
                                {deletingId === item._id ? (
                                  "..."
                                ) : (
                                  <Trash2 size={16} />
                                )}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE PAYROLL MODAL */}

      {showForm && canManage && (
        <div
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 15,
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 15,
              padding: 25,
              width: "100%",
              maxWidth: 540,
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 20,
              }}
            >
              <div>
                <h2
                  style={{
                    color: "#075E63",
                    margin: 0,
                  }}
                >
                  Create Payroll
                </h2>

                <p
                  style={{
                    color: "#718581",
                    fontSize: 13,
                  }}
                >
                  Enter monthly salary details.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                style={{
                  border: "none",
                  background: "#edf5f4",
                  borderRadius: 8,
                  padding: 9,
                  cursor: "pointer",
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreate}>
              <label style={styles.label}>
                Employee
              </label>

              <select
                required
                style={{
                  ...styles.input,
                  marginBottom: 15,
                }}
                value={form.employeeId}
                onChange={(e) => {
                  const selected = employees.find(
                    (employee) =>
                      employee._id === e.target.value
                  );

                  setForm((previous) => ({
                    ...previous,
                    employeeId: e.target.value,
                    basicSalary: selected?.salary ?? "",
                  }));
                }}
              >
                <option value="">
                  Select Employee
                </option>

                {employees.map((employee) => (
                  <option
                    key={employee._id}
                    value={employee._id}
                  >
                    {employee.firstName}{" "}
                    {employee.lastName}
                    {" - "}
                    {employee.employeeId || employee.email}
                  </option>
                ))}
              </select>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(2, minmax(0, 1fr))",
                  gap: 12,
                }}
              >
                <div>
                  <label style={styles.label}>
                    Month
                  </label>

                  <select
                    style={styles.input}
                    value={form.month}
                    onChange={(e) =>
                      handleFormChange(
                        "month",
                        Number(e.target.value)
                      )
                    }
                  >
                    {MONTHS.map((month, index) => (
                      <option
                        key={month}
                        value={index + 1}
                      >
                        {month}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={styles.label}>
                    Year
                  </label>

                  <input
                    type="number"
                    min="2000"
                    max="2100"
                    required
                    style={styles.input}
                    value={form.year}
                    onChange={(e) =>
                      handleFormChange(
                        "year",
                        e.target.value
                      )
                    }
                  />
                </div>
              </div>

              <div style={{ marginTop: 15 }}>
                <label style={styles.label}>
                  Basic Salary (₹)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  style={styles.input}
                  value={form.basicSalary}
                  onChange={(e) =>
                    handleFormChange(
                      "basicSalary",
                      e.target.value
                    )
                  }
                  placeholder="Enter basic salary"
                />
              </div>

              <div style={{ marginTop: 15 }}>
                <label style={styles.label}>
                  Allowances (₹)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  style={styles.input}
                  value={form.allowances}
                  onChange={(e) =>
                    handleFormChange(
                      "allowances",
                      e.target.value
                    )
                  }
                  placeholder="Enter allowances"
                />
              </div>

              <div style={{ marginTop: 15 }}>
                <label style={styles.label}>
                  Deductions (₹)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  style={styles.input}
                  value={form.deductions}
                  onChange={(e) =>
                    handleFormChange(
                      "deductions",
                      e.target.value
                    )
                  }
                  placeholder="Enter deductions"
                />
              </div>

              <div style={{ marginTop: 15 }}>
                <label style={styles.label}>
                  Notes
                </label>

                <textarea
                  rows="3"
                  maxLength={500}
                  style={styles.input}
                  value={form.notes}
                  onChange={(e) =>
                    handleFormChange(
                      "notes",
                      e.target.value
                    )
                  }
                  placeholder="Optional payroll notes..."
                />
              </div>

              <div
                style={{
                  background: "#eff8f6",
                  padding: 15,
                  borderRadius: 9,
                  marginTop: 18,
                }}
              >
                <span
                  style={{
                    color: "#52736e",
                    fontSize: 13,
                  }}
                >
                  Net Salary
                </span>

                <h2
                  style={{
                    color: "#075E63",
                    margin: "5px 0 0",
                  }}
                >
                  {currency(
                    Number(form.basicSalary || 0) +
                    Number(form.allowances || 0) -
                    Number(form.deductions || 0)
                  )}
                </h2>

                <small style={{ color: "#718581" }}>
                  Basic Salary + Allowances - Deductions
                </small>
              </div>

              <button
                type="submit"
                disabled={saving}
                style={{
                  ...styles.button,
                  width: "100%",
                  marginTop: 20,
                  opacity: saving ? 0.7 : 1,
                }}
              >
                {saving ? (
                  <>
                    <RefreshCw size={17} />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus size={18} />
                    Create Payroll
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Payroll;