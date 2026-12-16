import { useState, useEffect } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Users,
} from "lucide-react";

const API_URL = "http://localhost:5000/api/employees";

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const emptyForm = {
    name: "",
    email: "",
    role: "",
    department: "",
    salary: "",
    status: "Active",
  };

  const [form, setForm] = useState(emptyForm);

  const getEmployeeName = (employee) =>
    `${employee.firstName} ${employee.lastName || ""}`.trim();

  const loadEmployees = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load employees.");
      }

      setEmployees(data);
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  const filteredEmployees = employees.filter((employee) =>
    `${getEmployeeName(employee)} ${employee.email} ${employee.designation} ${employee.department}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setError("");

      const nameParts = form.name.trim().split(/\s+/);

      const employeeData = {
        firstName: nameParts[0],
        lastName: nameParts.slice(1).join(" "),
        email: form.email.trim(),
        designation: form.role.trim(),
        department: form.department.trim(),
        salary: Number(form.salary),
        employmentStatus: form.status,
      };

      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(employeeData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save employee.");
      }

      await loadEmployees();
      closeForm();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    }
  };

  const handleEdit = (employee) => {
    setForm({
      name: getEmployeeName(employee),
      email: employee.email,
      role: employee.designation,
      department: employee.department,
      salary: String(employee.salary || ""),
      status: employee.employmentStatus,
    });

    setEditingId(employee._id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this employee?")) {
      return;
    }

    try {
      setError("");

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete employee.");
      }

      await loadEmployees();
    } catch (err) {
      setError(err.message || "Unable to delete employee.");
    }
  };

  return (
    <div className="employees-page">
      <div className="employees-header">
        <div>
          <p className="employees-subtitle">WORKSPACE / EMPLOYEES</p>
          <h1>Employee Directory</h1>
          <p>Manage your workforce and employee information.</p>
        </div>

        <button
          className="add-employee-btn"
          onClick={() => setShowForm(true)}
        >
          <Plus size={18} />
          Add Employee
        </button>
      </div>

      {error && (
        <div className="employee-error" role="alert">
          {error}
        </div>
      )}

      <div className="employee-summary">
        <div className="summary-icon">
          <Users size={23} />
        </div>

        <div>
          <span>Total Employees</span>
          <h2>{employees.length}</h2>
        </div>
      </div>

      <div className="employee-table-card">
        <div className="employee-table-header">
          <div>
            <h2>All Employees</h2>
            <p>View and manage your employees.</p>
          </div>

          <div className="employee-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrapper">
          <table className="employee-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>ROLE</th>
                <th>DEPARTMENT</th>
                <th>SALARY</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="no-employees">
                    Loading employees...
                  </td>
                </tr>
              ) : filteredEmployees.length > 0 ? (
                filteredEmployees.map((employee) => (
                  <tr key={employee._id}>
                    <td>
                      <div className="employee-name">
                        <div className="employee-avatar">
                          {getEmployeeName(employee).charAt(0).toUpperCase()}
                        </div>

                        <div>
                          <strong>{getEmployeeName(employee)}</strong>
                          <span>{employee.email}</span>
                        </div>
                      </div>
                    </td>

                    <td>{employee.designation}</td>
                    <td>{employee.department}</td>
                    <td>
                      ₹{Number(employee.salary || 0).toLocaleString("en-IN")}
                    </td>

                    <td>
                      <span
                        className={`employee-status ${
                          employee.employmentStatus === "Active"
                            ? "status-active"
                            : "status-leave"
                        }`}
                      >
                        {employee.employmentStatus}
                      </span>
                    </td>

                    <td>
                      <div className="employee-actions">
                        <button
                          onClick={() => handleEdit(employee)}
                          title="Edit employee"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          onClick={() => handleDelete(employee._id)}
                          title="Delete employee"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="no-employees">
                    No employees found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="employee-modal-overlay">
          <div className="employee-modal">
            <div className="modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Employee" : "Add New Employee"}
                </h2>
                <p>Enter employee information below.</p>
              </div>

              <button onClick={closeForm} className="modal-close">
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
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
                value={form.department}
                onChange={handleChange}
                placeholder="Enter department"
                required
              />

              <label>Monthly Salary (₹)</label>
              <input
                  type="number"
                  name="salary"
                  value={form.salary}
                  onChange={handleChange}
                  onWheel={(e) => e.currentTarget.blur()}
                  step="1"
                  min="1"
                  placeholder="Enter salary"
                  required
               />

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
                >
                  Cancel
                </button>

                <button type="submit" className="save-employee-btn">
                  {editingId ? "Update Employee" : "Save Employee"}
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