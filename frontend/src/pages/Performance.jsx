import { useEffect, useState } from "react";
import {
  TrendingUp,
  Target,
  Star,
  Users,
  Search,
  MessageSquare,
  Plus,
  Pencil,
  Trash2,
  X,
} from "lucide-react";

const API = "http://localhost:5000/api";

const emptyForm = {
  employeeId: "",
  rating: "",
  goals: "",
  completed: "",
  feedback: "",
};

function Performance() {
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [performanceResponse, employeeResponse] = await Promise.all([
        fetch(`${API}/performance`),
        fetch(`${API}/employees`),
      ]);

      if (!performanceResponse.ok || !employeeResponse.ok) {
        throw new Error("Unable to load data.");
      }

      const performanceData = await performanceResponse.json();
      const employeeData = await employeeResponse.json();

      setRecords(performanceData);
      setEmployees(employeeData);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const totalGoals = records.reduce(
    (total, record) => total + Number(record.goals || 0),
    0
  );

  const completedGoals = records.reduce(
    (total, record) => total + Number(record.completed || 0),
    0
  );

  const averageRating =
    records.length > 0
      ? records.reduce(
          (total, record) => total + Number(record.rating || 0),
          0
        ) / records.length
      : 0;

  const completionRate =
    totalGoals > 0
      ? Math.round((completedGoals / totalGoals) * 100)
      : 0;

  const filteredEmployees = records.filter((record) =>
    `${record.employeeName} ${record.role} ${record.department}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const getStatus = (rating) => {
    if (rating >= 4) return "Excellent";
    if (rating >= 3) return "Good";
    return "Needs Improvement";
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  };

  const openEditForm = (record) => {
    const employee = employees.find(
      (item) =>
        `${item.firstName} ${item.lastName || ""}`.trim() ===
        record.employeeName
    );

    setEditingId(record._id);

    setForm({
      employeeId: employee?._id || "",
      rating: record.rating,
      goals: record.goals,
      completed: record.completed,
      feedback: record.feedback || "",
    });

    setError("");
    setShowForm(true);
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const selectedEmployee = employees.find(
      (employee) => employee._id === form.employeeId
    );

    if (!selectedEmployee) {
      setError("Please select an employee.");
      return;
    }

    const goals = Number(form.goals);
    const completed = Number(form.completed);
    const rating = Number(form.rating);

    if (completed > goals) {
      setError("Completed goals cannot exceed total goals.");
      return;
    }

    if (
      goals < 0 ||
      completed < 0 ||
      rating < 0 ||
      rating > 5
    ) {
      setError("Please enter valid values.");
      return;
    }

    const payload = {
      employeeName: `${selectedEmployee.firstName} ${selectedEmployee.lastName || ""}`.trim(),
      role: selectedEmployee.designation,
      department: selectedEmployee.department,
      rating,
      goals,
      completed,
      feedback: form.feedback,
    };

    try {
      setSaving(true);

      const response = await fetch(
        editingId
          ? `${API}/performance/${editingId}`
          : `${API}/performance`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to save performance.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await fetchData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this record?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/performance/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Unable to delete performance record.");
      }

      await fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const selectedEmployee = employees.find(
    (employee) => employee._id === form.employeeId
  );

  return (
    <div className="performance-page">

      {/* PAGE HEADER */}
      <div
        className="performance-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "20px",
          flexWrap: "wrap",
        }}
      >
        <div>
          <div className="performance-breadcrumb">
            WORKSPACE / PERFORMANCE
          </div>

          <h1>Performance Management</h1>

          <p>
            Track employee performance, goals and achievements.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div className="performance-date">
            {new Date().toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>

          <button
            type="button"
            onClick={openAddForm}
            className="performance-add-button"
          >
            <Plus size={17} />
            Add Performance
          </button>
        </div>
      </div>

      {/* STATISTICS */}
      <div className="performance-stats">

        <div className="performance-stat-card">
          <div className="performance-stat-icon purple">
            <Users size={21} />
          </div>
          <p>Total Employees</p>
          <h2>{records.length}</h2>
          <span>Employees evaluated</span>
        </div>

        <div className="performance-stat-card">
          <div className="performance-stat-icon orange">
            <Star size={21} />
          </div>
          <p>Average Rating</p>
          <h2>{averageRating.toFixed(1)} / 5</h2>
          <span>Overall performance</span>
        </div>

        <div className="performance-stat-card">
          <div className="performance-stat-icon green">
            <Target size={21} />
          </div>
          <p>Goals Completed</p>
          <h2>{completedGoals}/{totalGoals}</h2>
          <span>Across all employees</span>
        </div>

        <div className="performance-stat-card">
          <div className="performance-stat-icon blue">
            <TrendingUp size={21} />
          </div>
          <p>Completion Rate</p>
          <h2>{completionRate}%</h2>
          <span>Goal achievement rate</span>
        </div>

      </div>

      {/* PERFORMANCE TABLE */}
      <div className="performance-table-card">

        <div className="performance-table-header">
          <div>
            <h2>Employee Performance</h2>
            <p>Review employee ratings and goal progress.</p>
          </div>

          <div className="performance-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {error && !showForm && (
          <p style={{ color: "#d94b55", padding: "12px 20px" }}>
            {error}
          </p>
        )}

        <div className="performance-table-wrapper">
          <table className="performance-table">

            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>DEPARTMENT</th>
                <th>RATING</th>
                <th>GOALS</th>
                <th>PROGRESS</th>
                <th>FEEDBACK</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="performance-empty">
                    Loading performance records...
                  </td>
                </tr>
              ) : filteredEmployees.length > 0 ? (
                filteredEmployees.map((record) => {
                  const progress =
                    record.goals > 0
                      ? Math.round(
                          (record.completed / record.goals) * 100
                        )
                      : 0;

                  const status = getStatus(record.rating);

                  return (
                    <tr key={record._id}>

                      <td>
                        <div className="performance-employee">
                          <div className="performance-avatar">
                            {record.employeeName?.charAt(0)}
                          </div>

                          <div>
                            <strong>{record.employeeName}</strong>
                            <span>{record.role}</span>
                          </div>
                        </div>
                      </td>

                      <td>{record.department}</td>

                      <td>
                        <span className="performance-rating">
                          <Star size={14} fill="currentColor" />
                          {Number(record.rating).toFixed(1)}
                        </span>
                      </td>

                      <td>
                        {record.completed}/{record.goals}
                      </td>

                      <td>
                        <div className="performance-progress">
                          <div className="performance-progress-track">
                            <div
                              className="performance-progress-fill"
                              style={{ width: `${progress}%` }}
                            />
                          </div>

                          <span>{progress}%</span>
                        </div>
                      </td>

                      <td>
                        <span className="performance-feedback">
                          <MessageSquare size={14} />
                          {record.feedback || "No feedback"}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`performance-status ${status.toLowerCase().replaceAll(" ", "-")}`}
                        >
                          {status}
                        </span>
                      </td>

                      <td>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button
                            type="button"
                            onClick={() => openEditForm(record)}
                            title="Edit"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(record._id)}
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>

                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8" className="performance-empty">
                    {search
                      ? "No matching performance records found."
                      : "No performance records yet. Click Add Performance to get started."}
                  </td>
                </tr>
              )}
            </tbody>

          </table>
        </div>
      </div>

      {/* ADD / EDIT FORM */}
      {showForm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(25, 15, 30, 0.55)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
            padding: "20px",
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: "18px",
              padding: "26px",
              width: "100%",
              maxWidth: "520px",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "22px",
              }}
            >
              <div>
                <h2 style={{ margin: 0 }}>
                  {editingId ? "Edit Performance" : "Add Performance"}
                </h2>

                <p style={{ margin: "6px 0 0", color: "#777" }}>
                  Enter employee performance details.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <label>Employee</label>

              <select
                name="employeeId"
                value={form.employeeId}
                onChange={handleChange}
                required
                disabled={Boolean(editingId)}
                style={inputStyle}
              >
                <option value="">Select employee</option>

                {employees.map((employee) => (
                  <option key={employee._id} value={employee._id}>
                    {employee.firstName} {employee.lastName} — {employee.department}
                  </option>
                ))}
              </select>

              {selectedEmployee && (
                <p style={{ color: "#777", fontSize: "13px" }}>
                  Designation: {selectedEmployee.designation}
                </p>
              )}

              <label>Performance Rating (0–5)</label>

              <input
                type="number"
                className="performance-number-input"
                name="rating"
                min="0"
                max="5"
                step="0.1"
                value={form.rating}
                onChange={handleChange}
                onWheel={(e) => e.currentTarget.blur()}
                required
                style={inputStyle}
              />

              <label>Total Goals</label>

              <input
                type="number"
                className="performance-number-input"
                name="goals"
                min="0"
                value={form.goals}
                onChange={handleChange}
                onWheel={(e) => e.currentTarget.blur()}
                required
                style={inputStyle}
              />

              <label>Completed Goals</label>

              <input
                type="number"
                className="performance-number-input"
                name="completed"
                min="0"
                max={form.goals || undefined}
                value={form.completed}
                onChange={handleChange}
                onWheel={(e) => e.currentTarget.blur()}
                required
                style={inputStyle}
              />

              <label>Manager Feedback</label>

              <textarea
                name="feedback"
                rows="3"
                value={form.feedback}
                onChange={handleChange}
                placeholder="Enter performance feedback..."
                style={{ ...inputStyle, resize: "vertical" }}
              />

              {error && (
                <p style={{ color: "#d94b55", fontSize: "13px" }}>
                  {error}
                </p>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "10px",
                  marginTop: "18px",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setError("");
                  }}
                  style={secondaryButtonStyle}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || employees.length === 0}
                  style={primaryButtonStyle}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Performance"
                    : "Save Performance"}
                </button>
              </div>

              {employees.length === 0 && (
                <p style={{ color: "#d94b55", fontSize: "13px" }}>
                  Add employees first before recording performance.
                </p>
              )}

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  padding: "11px 12px",
  margin: "7px 0 16px",
  border: "1px solid #e3dce5",
  borderRadius: "9px",
  fontSize: "14px",
  boxSizing: "border-box",
  background: "#fff",
};

const primaryButtonStyle = {
  background: "#9847B5",
  color: "#fff",
  border: "none",
  borderRadius: "9px",
  padding: "11px 16px",
  cursor: "pointer",
};

const secondaryButtonStyle = {
  background: "#f2edf3",
  color: "#301638",
  border: "none",
  borderRadius: "9px",
  padding: "11px 16px",
  cursor: "pointer",
};

export default Performance;