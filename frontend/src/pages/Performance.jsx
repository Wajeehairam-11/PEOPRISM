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
  Info,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useGuestData } from "../context/GuestDataContext";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API = API_BASE_URL;

const emptyForm = {
  employeeId: "",
  rating: "",
  goals: "",
  completed: "",
  feedback: "",
};

function Performance() {
  const {
    user,
    isGuest,
    guestView,
    isAdmin,
    isManager,
  } = useAuth();

  const isEmployee = user?.role === "Employee";

  const isGuestEmployeePreview =
    isGuest && guestView === "employee";

  const isPersonalView =
    isEmployee || isGuestEmployeePreview;

  const canManage =
    !isGuest && (isAdmin || isManager);

  const {
    performance: guestPerformance,
    employees: guestEmployees,
  } = useGuestData();

  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // LOAD PERFORMANCE RECORDS AND EMPLOYEES

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      // GUEST MODE

      if (isGuest) {
        const formattedEmployees = guestEmployees.map((employee) => {
          const nameParts = (
            employee.name ||
            `${employee.firstName || ""} ${employee.lastName || ""}`
          )
            .trim()
            .split(" ");

          return {
            ...employee,
            firstName: nameParts[0] || "",
            lastName: nameParts.slice(1).join(" "),
            designation:
              employee.role || employee.designation || "",
            employmentStatus:
              employee.status || employee.employmentStatus || "Active",
          };
        });

        setEmployees(formattedEmployees);

        let formattedRecords = guestPerformance.map((record) => {
          const employee = formattedEmployees.find(
            (item) =>
              item._id === record.employeeId ||
              item._id === record.employee ||
              item.name === record.employeeName
          );

          return {
            ...record,
            employeeName:
              record.employeeName ||
              record.name ||
              employee?.name ||
              "Sample Employee",
            role:
              record.role ||
              employee?.designation ||
              "Employee",
            department:
              record.department ||
              employee?.department ||
              "Not assigned",
            goals: Number(record.goals) || 0,
            completed: Number(record.completed) || 0,
            rating: Number(record.rating) || 0,
            feedback: record.feedback || "",
          };
        });

        // EMPLOYEE PREVIEW: ONLY E001 RECORD

        if (isGuestEmployeePreview) {
          const previewEmployee = formattedEmployees.find(
            (employee) => employee._id === "E001"
          );

          const previewName = (
            previewEmployee?.name ||
            "Aarav Sharma"
          ).trim().toLowerCase();

          formattedRecords = formattedRecords.filter((record) => {
            const recordName = (
              record.employeeName || ""
            ).trim().toLowerCase();

            const employeeId =
              record.employeeId ||
              record.employee?._id ||
              record.employee;

            return (
              employeeId === "E001" ||
              employeeId === previewEmployee?._id ||
              recordName === previewName
            );
          });
        }

        setRecords(formattedRecords);
        return;
      }

      // REGISTERED USER

      const token = localStorage.getItem("peoprism_token");

      if (!token) {
        throw new Error("Session expired. Please log in again.");
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [performanceResponse, employeeResponse] =
        await Promise.all([
          fetch(`${API}/performance`, { headers }),
          fetch(`${API}/employees`, { headers }),
        ]);

      const performanceData = await performanceResponse.json();
      const employeeData = await employeeResponse.json();

      if (!performanceResponse.ok || !employeeResponse.ok) {
        throw new Error(
          performanceData.message ||
            employeeData.message ||
            "Unable to load performance data."
        );
      }

      setRecords(
        Array.isArray(performanceData) ? performanceData : []
      );

      setEmployees(
        Array.isArray(employeeData) ? employeeData : []
      );
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [
    isGuest,
    guestView,
    user,
    guestPerformance,
    guestEmployees,
  ]);

  // PERFORMANCE STATISTICS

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
          (total, record) =>
            total + Number(record.rating || 0),
          0
        ) / records.length
      : 0;

  const completionRate =
    totalGoals > 0
      ? Math.round((completedGoals / totalGoals) * 100)
      : 0;

  const filteredEmployees = records.filter((record) =>
    `${record.employeeName || ""} ${record.role || ""} ${
      record.department || ""
    }`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const getStatus = (rating) => {
    if (rating >= 4) return "Excellent";
    if (rating >= 3) return "Good";
    return "Needs Improvement";
  };

  // ADD PERFORMANCE

  const handleAddPerformance = () => {
    if (!canManage) return;

    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  };

  // EDIT PERFORMANCE

  const handleEditPerformance = (record) => {
    if (!canManage) return;

    const employee = employees.find(
      (item) =>
        item._id === record.employee ||
        item._id === record.employeeId ||
        `${item.firstName} ${item.lastName || ""}`.trim() ===
          record.employeeName
    );

    setEditingId(record._id);

    setForm({
      employeeId:
        employee?._id ||
        record.employee ||
        record.employeeId ||
        "",
      rating: record.rating,
      goals: record.goals,
      completed: record.completed,
      feedback: record.feedback || "",
    });

    setError("");
    setShowForm(true);
  };

  // FORM INPUT CHANGE

  const handleChange = (e) => {
    if (!canManage) return;

    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  // ADD OR UPDATE PERFORMANCE

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!canManage) return;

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

    if (
      !Number.isFinite(goals) ||
      !Number.isFinite(completed) ||
      !Number.isFinite(rating)
    ) {
      setError("Please enter valid numbers.");
      return;
    }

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

    const employeeName =
      `${selectedEmployee.firstName} ${
        selectedEmployee.lastName || ""
      }`.trim();

    const payload = {
      employeeId: selectedEmployee._id,
      employeeName,
      role:
        selectedEmployee.designation ||
        selectedEmployee.role,
      department: selectedEmployee.department,
      rating,
      goals,
      completed,
      feedback: form.feedback.trim(),
    };

    try {
      setSaving(true);

      const token = localStorage.getItem("peoprism_token");

      if (!token) {
        throw new Error("Session expired. Please log in again.");
      }

      const response = await fetch(
        editingId
          ? `${API}/performance/${editingId}`
          : `${API}/performance`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to save performance."
        );
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await fetchData();
    } catch (err) {
      setError(err.message || "Unable to save performance.");
    } finally {
      setSaving(false);
    }
  };

  // DELETE PERFORMANCE

  const handleDelete = async (id) => {
    if (!canManage) return;

    if (
      !window.confirm(
        "Are you sure you want to delete this record?"
      )
    ) {
      return;
    }

    try {
      setError("");

      const token = localStorage.getItem("peoprism_token");

      if (!token) {
        throw new Error("Session expired. Please log in again.");
      }

      const response = await fetch(
        `${API}/performance/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            "Unable to delete performance record."
        );
      }

      await fetchData();
    } catch (err) {
      setError(
        err.message || "Unable to delete performance record."
      );
    }
  };

  const selectedEmployee = employees.find(
    (employee) => employee._id === form.employeeId
  );

  return (
    <div className="performance-page">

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
          <Info size={20} />

          <div>
            <strong style={{ fontSize: "14px" }}>
              Guest Demo Mode — Sample Data
            </strong>

            <p
              style={{
                margin: "4px 0 0",
                fontSize: "12px",
              }}
            >
              {isGuestEmployeePreview
                ? "You are viewing sample performance records for Aarav Sharma."
                : "You are exploring PEOPRISM using sample employee data. These are not real employee records."}
            </p>
          </div>
        </div>
      )}

      {/* PAGE HEADER */}

      <div className="performance-header">
        <div>
          <div className="performance-breadcrumb">
            WORKSPACE / PERFORMANCE
          </div>

          <h1>
            {isPersonalView
              ? "My Performance"
              : isGuest
              ? "Performance Demo"
              : isManager
              ? "Department Performance"
              : "Performance Management"}
          </h1>

          <p>
            {isPersonalView
              ? "View your performance ratings, goals and manager feedback."
              : isGuest
              ? "Explore sample employee performance records."
              : "Track employee performance, goals and achievements."}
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
            className="performance-date"
            style={{ alignSelf: "flex-end" }}
          >
            {new Date().toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>

          {canManage && (
            <button
              className="add-employee-btn"
              onClick={handleAddPerformance}
              type="button"
              style={{ alignSelf: "flex-end" }}
            >
              <Plus size={18} />
              Add Performance
            </button>
          )}
        </div>
      </div>

      {/* STATISTICS */}

      <div className="performance-stats">

        <div className="performance-stat-card">
          <div className="performance-stat-icon purple">
            <Users size={21} />
          </div>

          <p>
            {isPersonalView
              ? "My Evaluations"
              : "Total Evaluations"}
          </p>

          <h2>{loading ? "..." : records.length}</h2>

          <span>
            {isPersonalView
              ? "Your performance records"
              : "Employees evaluated"}
          </span>
        </div>

        <div className="performance-stat-card">
          <div className="performance-stat-icon orange">
            <Star size={21} />
          </div>

          <p>Average Rating</p>

          <h2>
            {loading ? "..." : `${averageRating.toFixed(1)} / 5`}
          </h2>

          <span>
            {isPersonalView
              ? "Your average rating"
              : "Overall performance"}
          </span>
        </div>

        <div className="performance-stat-card">
          <div className="performance-stat-icon green">
            <Target size={21} />
          </div>

          <p>Goals Completed</p>

          <h2>
            {loading ? "..." : `${completedGoals}/${totalGoals}`}
          </h2>

          <span>
            {isPersonalView
              ? "Your completed goals"
              : "Across accessible employees"}
          </span>
        </div>

        <div className="performance-stat-card">
          <div className="performance-stat-icon blue">
            <TrendingUp size={21} />
          </div>

          <p>Completion Rate</p>

          <h2>{loading ? "..." : `${completionRate}%`}</h2>

          <span>
            {isPersonalView
              ? "Your goal achievement"
              : "Goal achievement rate"}
          </span>
        </div>

      </div>

      {/* PERFORMANCE TABLE */}

      <div className="performance-table-card">

        <div className="performance-table-header">
          <div>
            <h2>
              {isPersonalView
                ? "My Performance Records"
                : "Employee Performance"}
            </h2>

            <p>
              {isPersonalView
                ? "Your ratings, goal progress and manager feedback."
                : "Review employee ratings and goal progress."}
            </p>
          </div>

          {!isPersonalView && (
            <div className="performance-search">
              <Search size={17} />

              <input
                type="text"
                placeholder="Search employees..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}
        </div>

        {error && !showForm && (
          <p className="performance-error">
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
                {canManage && <th>ACTIONS</th>}
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td
                    colSpan={canManage ? 8 : 7}
                    className="performance-empty"
                  >
                    Loading performance records...
                  </td>
                </tr>
              ) : error && records.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 8 : 7}
                    className="performance-empty"
                  >
                    {error}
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
                          <Star
                            size={14}
                            fill="currentColor"
                          />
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
                              style={{
                                width: `${progress}%`,
                              }}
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
                          className={`performance-status ${status
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {status}
                        </span>
                      </td>

                      {canManage && (
                        <td>
                          <div className="performance-actions">

                            <button
                              type="button"
                              className="edit-btn"
                              onClick={() =>
                                handleEditPerformance(record)
                              }
                              title="Edit"
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              className="delete-btn"
                              onClick={() =>
                                handleDelete(record._id)
                              }
                              title="Delete"
                            >
                              <Trash2 size={16} />
                            </button>

                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={canManage ? 8 : 7}
                    className="performance-empty"
                  >
                    {search
                      ? "No matching performance records found."
                      : isPersonalView
                      ? "Your performance has not been evaluated yet."
                      : "No performance records available."}
                  </td>
                </tr>
              )}

            </tbody>
          </table>
        </div>
      </div>

      {/* ADD / EDIT MODAL */}

      {showForm && canManage && (
        <div className="employee-modal-overlay">

          <div className="employee-modal">

            <div className="modal-header">
              <div>
                <h2>
                  {editingId
                    ? "Edit Performance"
                    : "Add Performance"}
                </h2>

                <p>
                  Enter employee performance details below.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setError("");
                }}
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

              <label>Employee</label>

              <select
                name="employeeId"
                value={form.employeeId}
                onChange={handleChange}
                required
                disabled={Boolean(editingId)}
              >
                <option value="">Select employee</option>

                {employees.map((employee) => (
                  <option
                    key={employee._id}
                    value={employee._id}
                  >
                    {employee.firstName} {employee.lastName} —{" "}
                    {employee.department}
                  </option>
                ))}
              </select>

              {selectedEmployee && (
                <p className="performance-designation">
                  Designation: {selectedEmployee.designation}
                </p>
              )}

              <label>Performance Rating (0–5)</label>

              <input
                type="number"
                name="rating"
                min="0"
                max="5"
                step="0.1"
                value={form.rating}
                onChange={handleChange}
                onWheel={(e) => e.currentTarget.blur()}
                placeholder="Enter rating"
                required
              />

              <label>Total Goals</label>

              <input
                type="number"
                name="goals"
                min="0"
                value={form.goals}
                onChange={handleChange}
                onWheel={(e) => e.currentTarget.blur()}
                placeholder="Enter total goals"
                required
              />

              <label>Completed Goals</label>

              <input
                type="number"
                name="completed"
                min="0"
                max={form.goals || undefined}
                value={form.completed}
                onChange={handleChange}
                onWheel={(e) => e.currentTarget.blur()}
                placeholder="Enter completed goals"
                required
              />

              <label>Manager Feedback</label>

              <textarea
                name="feedback"
                rows="3"
                value={form.feedback}
                onChange={handleChange}
                placeholder="Enter performance feedback..."
                style={{
                  width: "100%",
                  padding: "12px 13px",
                  border: "1px solid #e9e1eb",
                  borderRadius: "9px",
                  outline: "none",
                  background: "#fdfbfd",
                  color: "#392b40",
                  fontSize: "12px",
                  marginBottom: "17px",
                  resize: "vertical",
                  boxSizing: "border-box",
                  fontFamily: "inherit",
                }}
              />

              <div className="modal-buttons">

                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setShowForm(false);
                    setError("");
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-employee-btn"
                  disabled={saving || employees.length === 0}
                  style={{
                    background: "#075E63",
                    color: "#FFFFFF",
                    border: "1px solid #075E63",
                    borderRadius: "10px",
                    cursor: saving ? "not-allowed" : "pointer",
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Performance"
                    : "Save Performance"}
                </button>

              </div>

              {employees.length === 0 && (
                <p className="performance-error">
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

export default Performance;