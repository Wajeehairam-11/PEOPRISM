import { useState, useEffect } from "react";

import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Users,
  Info,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useGuestData } from "../context/GuestDataContext";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API_URL = `${API_BASE_URL}/employees`;

function Employees() {
  const {
    user,
    department,
    isGuest,
    guestView,
    canManageEmployees,
    isManager,
    isEmployee,
  } = useAuth();

  const { employees: guestEmployees } = useGuestData();

  const [employees, setEmployees] = useState([]);
  const [guestNotice, setGuestNotice] = useState(false);

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isGuestEmployeePreview =
    isGuest && guestView === "employee";

  const emptyForm = {
    name: "",
    email: "",
    role: "",
    department: department || "",
    salary: "",
    status: "Active",
    accountRole: "Employee",
    password: "",
  };

  const [form, setForm] = useState(emptyForm);

  const showGuestRestriction = () => {
    setGuestNotice(true);
  };

  const getEmployeeName = (employee) =>
    employee.name ||
    `${employee.firstName || ""} ${employee.lastName || ""}`.trim();

  // FORMAT SALARY

  const formatSalary = (salary) => {
    const amount = Number(salary || 0);

    if (!Number.isFinite(amount)) {
      return "0";
    }

    return amount.toLocaleString("en-IN");
  };

  // LOAD EMPLOYEES

  const loadEmployees = async () => {
    try {
      setLoading(true);
      setError("");

      if (isGuest) {
        const previewEmployees =
          guestView === "employee"
            ? (guestEmployees || []).filter(
                (employee) => employee._id === "E001"
              )
            : guestEmployees || [];

        const formattedEmployees = previewEmployees.map(
          (employee) => {
            const name = getEmployeeName(employee);
            const nameParts = name.split(" ");

            return {
              ...employee,
              name,
              firstName: nameParts[0],
              lastName: nameParts.slice(1).join(" "),
              designation: employee.designation || employee.role,
              employmentStatus:
                employee.employmentStatus || employee.status,
            };
          }
        );

        setEmployees(formattedEmployees);
        return;
      }

      const token = localStorage.getItem("peoprism_token");

      if (!token) {
        setEmployees([]);
        return;
      }

      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to load employees."
        );
      }

      setEmployees(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.message || "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, [isGuest, guestView, user, guestEmployees]);

  // SEARCH

  const filteredEmployees = employees.filter((employee) =>
    `${getEmployeeName(employee)} ${employee.email || ""} ${
      employee.designation || ""
    } ${employee.department || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // FORM CHANGE

  const handleChange = (e) => {
    if (isGuest || !canManageEmployees) return;

    const { name, value } = e.target;

    // SALARY: ALLOW NUMBERS ONLY

    if (name === "salary") {
      if (value !== "" && !/^\d+$/.test(value)) {
        return;
      }

      setForm((previousForm) => ({
        ...previousForm,
        salary: value,
      }));

      return;
    }

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  };

  // OPEN ADD FORM

  const handleAddEmployee = () => {
    if (isGuest) {
      showGuestRestriction();
      return;
    }

    if (!canManageEmployees) return;

    setForm({
      ...emptyForm,
      department: isManager ? department : "",
    });

    setEditingId(null);
    setShowForm(true);
    setError("");
  };

  // CLOSE FORM

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm({
      ...emptyForm,
      department: isManager ? department : "",
    });
    setError("");
  };

  // ADD OR UPDATE EMPLOYEE

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isGuest || !canManageEmployees || saving) return;

    const nameParts = form.name.trim().split(/\s+/);

    if (
      !form.name.trim() ||
      !form.email.trim() ||
      !form.role.trim() ||
      !(isManager ? department : form.department).trim() ||
      !form.salary
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    const salaryAmount = Number(form.salary);

    if (
      !/^\d+$/.test(form.salary) ||
      salaryAmount < 1 ||
      !Number.isSafeInteger(salaryAmount)
    ) {
      setError("Please enter a valid salary.");
      return;
    }

    if (
      !editingId &&
      form.accountRole === "Manager" &&
      form.password.length < 8
    ) {
      setError(
        "Manager password must contain at least 8 characters."
      );
      return;
    }

    const token = localStorage.getItem("peoprism_token");

    if (!token) {
      setError(
        "Your session has expired. Please login again."
      );
      return;
    }

    const employeeData = {
      firstName: nameParts[0],
      lastName: nameParts.slice(1).join(" "),
      email: form.email.trim(),
      designation: form.role.trim(),
      department: isManager
        ? department
        : form.department.trim(),
      salary: salaryAmount,
      employmentStatus: form.status,
    };

    try {
      setSaving(true);
      setError("");

      // CREATE MANAGER ACCOUNT + EMPLOYEE RECORD

      if (!editingId && form.accountRole === "Manager") {
        const response = await fetch(
          `${API_BASE_URL}/auth/create-manager`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              name: form.name.trim(),
              email: form.email.trim(),
              password: form.password,
              department: employeeData.department,
              designation: employeeData.designation,
              salary: employeeData.salary,
              employmentStatus:
                employeeData.employmentStatus,
            }),
          }
        );

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.message ||
              "Unable to create Manager account."
          );
        }

        await loadEmployees();

        setShowForm(false);
        setEditingId(null);
        setForm({
          ...emptyForm,
          department: isManager ? department : "",
        });
        setError("");

        return;
      }

      // NORMAL EMPLOYEE CREATE / UPDATE

      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(employeeData),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save employee."
        );
      }

      await loadEmployees();

      setShowForm(false);
      setEditingId(null);
      setForm({
        ...emptyForm,
        department: isManager ? department : "",
      });
      setError("");
    } catch (err) {
      setError(
        err.message || "Something went wrong while saving."
      );
    } finally {
      setSaving(false);
    }
  };

  // EDIT EMPLOYEE

  const handleEdit = (employee) => {
    if (isGuest || !canManageEmployees) return;

    setForm({
      name: getEmployeeName(employee),
      email: employee.email || "",
      role: employee.designation || "",
      department: employee.department || "",
      salary:
        employee.salary !== undefined &&
        employee.salary !== null
          ? String(employee.salary)
          : "",
      status: employee.employmentStatus || "Active",
      accountRole: "Employee",
      password: "",
    });

    setEditingId(employee._id);
    setShowForm(true);
    setError("");
  };

  // DELETE EMPLOYEE

  const handleDelete = async (id) => {
    if (isGuest || !canManageEmployees) return;

    if (
      !window.confirm(
        "Are you sure you want to delete this employee?"
      )
    ) {
      return;
    }

    try {
      setError("");

      const token = localStorage.getItem("peoprism_token");

      if (!token) {
        throw new Error("Please login again.");
      }

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to delete employee."
        );
      }

      await loadEmployees();
    } catch (err) {
      setError(
        err.message || "Unable to delete employee."
      );
    }
  };

  // PAGE CONTENT

  const pageTitle = isGuestEmployeePreview
    ? "My Employee Details"
    : isEmployee
    ? "My Employee Details"
    : isManager
    ? "My Team"
    : "Employee Directory";

  const pageDescription = isGuestEmployeePreview
    ? "Explore a sample employee's personal employment information."
    : isEmployee
    ? "View your personal employment information."
    : isManager
    ? "Manage employees in your assigned department."
    : "Manage your workforce and employee information.";

  const tableTitle =
    isGuestEmployeePreview || isEmployee
      ? "My Details"
      : "All Employees";

  return (
    <div className="employees-page">

      {/* GUEST NOTICE */}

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

            <p
              style={{
                margin: "4px 0 0",
                fontSize: "13px",
              }}
            >
              {isGuestEmployeePreview
                ? "You are viewing a sample employee's personal record."
                : "You are viewing sample employee records. Changes are available only to registered users."}
            </p>
          </div>
        </div>
      )}

      {/* PAGE HEADER */}

      <div className="employees-header">
        <div>
          <p className="employees-subtitle">
            WORKSPACE / EMPLOYEES
          </p>

          <h1>{pageTitle}</h1>

          <p>{pageDescription}</p>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "10px",
            maxWidth: "370px",
            width: "100%",
          }}
        >
          {canManageEmployees && !isGuest && (
            <button
              type="button"
              className="add-employee-btn"
              onClick={handleAddEmployee}
            >
              <Plus size={18} />
              Add Employee
            </button>
          )}

          {isGuest && guestView === "management" && (
            <button
              type="button"
              className="add-employee-btn"
              onClick={showGuestRestriction}
            >
              <Plus size={18} />
              Add Employee
            </button>
          )}

          {isGuest &&
            guestView === "management" &&
            guestNotice && (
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
                </span>

                <button
                  type="button"
                  onClick={() => setGuestNotice(false)}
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

      {/* SUMMARY */}

      <div className="table-wrapper">
        <div className="employee-summary">
          <div className="summary-icon">
            <Users size={23} />
          </div>

          <div>
            <span>
              {isEmployee || isGuestEmployeePreview
                ? "My Employee Record"
                : "Total Employees"}
            </span>

            <h2>{employees.length}</h2>
          </div>
        </div>

        {/* EMPLOYEE TABLE */}

        <div className="employee-table-card">
          <div className="employee-table-header">
            <div>
              <h2>{tableTitle}</h2>

              <p>
                {isGuestEmployeePreview
                  ? "Personal employment information for the demo employee."
                  : isGuest
                  ? "Explore the sample employee directory."
                  : isEmployee
                  ? "Your registered employment information."
                  : isManager
                  ? `Department: ${department || "Not assigned"}`
                  : "View and manage your employees."}
              </p>
            </div>

            <div className="employee-search">
              <Search size={18} />

              <input
                type="text"
                placeholder={
                  isGuestEmployeePreview || isEmployee
                    ? "Search my details..."
                    : "Search employees..."
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {error && !showForm && (
            <div
              role="alert"
              style={{
                padding: "12px 14px",
                margin: "12px 0",
                borderRadius: "10px",
                background: "#FCEBED",
                color: "#B42332",
                fontSize: "13px",
              }}
            >
              {error}
            </div>
          )}

          <div className="employee-table-scroll">
            <table className="employee-table">
              <thead>
                <tr>
                  <th>EMPLOYEE</th>
                  <th>EMPLOYEE ID</th>
                  <th>ROLE</th>
                  <th>DEPARTMENT</th>
                  <th>SALARY</th>
                  <th>STATUS</th>

                  {canManageEmployees && !isGuest && (
                    <th>ACTIONS</th>
                  )}
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td
                      colSpan={
                        canManageEmployees && !isGuest ? 7 : 6
                      }
                      className="no-employees"
                    >
                      Loading employees...
                    </td>
                  </tr>
                ) : filteredEmployees.length > 0 ? (
                  filteredEmployees.map((employee) => (
                    <tr
                      key={employee._id || employee.email}
                    >
                      <td>
                        <div className="employee-name">
                          <div className="employee-avatar">
                            {getEmployeeName(employee)
                              .charAt(0)
                              .toUpperCase()}
                          </div>

                          <div>
                            <strong>
                              {getEmployeeName(employee)}
                            </strong>

                            <span>{employee.email}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="employee-id">
                          {employee.employeeId || "Not Assigned"}
                        </span>
                      </td>

                      <td>
                        {employee.designation || "—"}
                      </td>

                      <td>
                        {employee.department || "—"}
                      </td>

                      <td>
                        ₹{formatSalary(employee.salary)}
                      </td>

                      <td>
                        <span
                          className={`employee-status ${
                            employee.employmentStatus === "Active"
                              ? "status-active"
                              : "status-leave"
                          }`}
                        >
                          {employee.employmentStatus || "Active"}
                        </span>
                      </td>

                      {canManageEmployees && !isGuest && (
                        <td>
                          <div className="employee-actions">
                            <button
                              type="button"
                              className="edit-btn"
                              onClick={() =>
                                handleEdit(employee)
                              }
                              title="Edit employee"
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              type="button"
                              className="delete-btn"
                              onClick={() =>
                                handleDelete(employee._id)
                              }
                              title="Delete employee"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={
                        canManageEmployees && !isGuest ? 7 : 6
                      }
                      className="no-employees"
                    >
                      No employee records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ADD / EDIT MODAL */}

      {showForm && canManageEmployees && !isGuest && (
        <div className="employee-modal-overlay">
          <div className="employee-modal">

            <div className="modal-header">
              <div>
                <h2>
                  {editingId
                    ? "Edit Employee"
                    : "Add New Employee"}
                </h2>

                <p>Enter employee information below.</p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                className="modal-close"
                disabled={saving}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {error && (
                <div
                  role="alert"
                  style={{
                    padding: "11px 13px",
                    marginBottom: "14px",
                    borderRadius: "9px",
                    background: "#FCEBED",
                    border: "1px solid #F3C5CB",
                    color: "#B42332",
                    fontSize: "13px",
                  }}
                >
                  {error}
                </div>
              )}

              <label>Full Name</label>

              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter full name"
                required
              />

              <label>Email Address</label>

              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter email address"
                required
              />

              {!editingId && (
                <>
                  <label>Account Role</label>

                  <select
                    name="accountRole"
                    value={form.accountRole}
                    onChange={handleChange}
                  >
                    <option value="Employee">
                      Employee
                    </option>

                    <option value="Manager">
                      Manager
                    </option>
                  </select>

                  {form.accountRole === "Manager" && (
                    <>
                      <label>Manager Login Password</label>

                      <input
                        type="password"
                        name="password"
                        value={form.password}
                        onChange={handleChange}
                        placeholder="Minimum 8 characters"
                        minLength="8"
                        autoComplete="new-password"
                        required
                      />

                      <p
                        style={{
                          fontSize: "12px",
                          color: "#64748B",
                          marginTop: "4px",
                        }}
                      >
                        This password will be used by the Manager to log in.
                      </p>
                    </>
                  )}
                </>
              )}

              <label>Job Role</label>

              <input
                name="role"
                value={form.role}
                onChange={handleChange}
                placeholder="Enter job role"
                required
              />

              <label>Department</label>

              <input
                name="department"
                value={
                  isManager ? department : form.department
                }
                onChange={handleChange}
                placeholder="Enter department"
                disabled={isManager}
                required
              />

              {/* UPDATED SALARY FIELD */}

              <label>Monthly Salary (₹)</label>

              <input
                type="text"
                inputMode="numeric"
                name="salary"
                value={form.salary}
                onChange={handleChange}
                placeholder="Enter monthly salary"
                autoComplete="off"
                required
              />

              <p
                style={{
                  fontSize: "12px",
                  color: "#64748B",
                  marginTop: "4px",
                  marginBottom: "12px",
                }}
              >
                Enter salary in rupees. Only numbers are allowed.
              </p>

              <label>Employment Status</label>

              <select
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>

              <div className="modal-buttons">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-employee-btn"
                  disabled={saving}
                  style={{
                    background: "#075E63",
                    color: "#FFFFFF",
                    border: "1px solid #075E63",
                    borderRadius: "10px",
                    cursor: saving
                      ? "not-allowed"
                      : "pointer",
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Employee"
                    : "Save Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Employees;