import { useEffect, useState } from "react";

import {
  Search,
  Plus,
  Pencil,
  Trash2,
  X,
  Building2,
  Users,
  UserRound,
  Info,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useGuestData } from "../context/GuestDataContext";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API_URL = `${API_BASE_URL}/departments`;

function Departments() {
  const {
    user,
    department: userDepartment,
    isGuest,
    isAdmin,
    guestView,
  } = useAuth();

  const {
    departments: guestDepartments,
    employees: guestEmployees,
  } = useGuestData();

  const isManagementView =
    isAdmin || (isGuest && guestView === "management");

  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [guestNotice, setGuestNotice] = useState(false);

  const emptyForm = {
    name: "",
    head: "",
    employees: "",
    description: "",
  };

  const [form, setForm] = useState(emptyForm);

  // GUEST RESTRICTION

  const showGuestRestriction = () => {
    setGuestNotice(true);
    setShowForm(false);
  };

  // LOAD DEPARTMENTS

  const fetchDepartments = async () => {
    try {
      setLoading(true);
      setError("");

      // GUEST MODE SAMPLE DATA

      if (isGuest) {
        const formattedDepartments = (
          guestDepartments || []
        ).map((item) => {
          const actualEmployeeCount = (
            guestEmployees || []
          ).filter(
            (employee) =>
              employee.department?.trim().toLowerCase() ===
              item.name?.trim().toLowerCase()
          ).length;

          return {
            ...item,
            head: item.head || "Not assigned",
            employees: actualEmployeeCount,
          };
        });

        setDepartments(formattedDepartments);
        return;
      }

      // REGISTERED USER DATA

      const token = localStorage.getItem("peoprism_token");

      if (!token) {
        setDepartments([]);
        throw new Error("Please login to view departments.");
      }

      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to fetch departments."
        );
      }

      const departmentList = Array.isArray(data) ? data : [];

      // MANAGER AND EMPLOYEE: ASSIGNED DEPARTMENT ONLY

      if (!isAdmin && userDepartment) {
        setDepartments(
          departmentList.filter(
            (item) =>
              item.name?.trim().toLowerCase() ===
              userDepartment.trim().toLowerCase()
          )
        );
      } else {
        setDepartments(departmentList);
      }
    } catch (err) {
      setError(err.message || "Unable to load departments.");
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, [
    isGuest,
    user,
    guestDepartments,
    guestEmployees,
    userDepartment,
    isAdmin,
  ]);

  // SEARCH

  const filteredDepartments = departments.filter((item) =>
    `${item.name || ""} ${item.head || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // INPUT CHANGE

  const handleChange = (e) => {
    if (!isAdmin || isGuest) return;

    const { name, value } = e.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  };

  // CLOSE FORM

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setError("");
    setForm(emptyForm);
  };

  // OPEN ADD FORM

  const handleAdd = () => {
    if (isGuest) {
      showGuestRestriction();
      return;
    }

    if (!isAdmin) return;

    setError("");
    setGuestNotice(false);
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  // ADD OR UPDATE DEPARTMENT

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!isAdmin || isGuest || saving) return;

    const departmentData = {
      name: form.name.trim(),
      head: form.head.trim() || "Not assigned",
      employees: Number(form.employees),
      description: form.description.trim(),
    };

    if (!departmentData.name || !departmentData.description) {
      setError("Please fill in all required fields.");
      return;
    }

    if (
      form.employees === "" ||
      !Number.isFinite(departmentData.employees) ||
      departmentData.employees < 0
    ) {
      setError("Please enter a valid number of employees.");
      return;
    }

    const token = localStorage.getItem("peoprism_token");

    if (!token) {
      setError("Your session has expired. Please login again.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(departmentData),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to save department."
        );
      }

      await fetchDepartments();

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      setError("");
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  // EDIT DEPARTMENT

  const handleEdit = (item) => {
    if (!isAdmin || isGuest) return;

    setForm({
      name: item.name || "",
      head: item.head || "",
      employees: String(item.employees ?? 0),
      description: item.description || "",
    });

    setEditingId(item._id);
    setError("");
    setGuestNotice(false);
    setShowForm(true);
  };

  // DELETE DEPARTMENT

  const handleDelete = async (id) => {
    if (!isAdmin || isGuest) return;

    if (
      !window.confirm(
        "Are you sure you want to delete this department?"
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
          data.message || "Unable to delete department."
        );
      }

      await fetchDepartments();
    } catch (err) {
      setError(err.message || "Unable to delete department.");
    }
  };

  // PAGE TEXT

  const pageTitle = isManagementView
    ? "Department Management"
    : "My Department";

  const pageDescription = isManagementView
    ? "Organize teams and manage your organizational structure."
    : "View your assigned department and team information.";

  return (
    <div className="departments-page">

      {/* GUEST BANNER */}

      {isGuest && (
        <div
          className="guest-demo-banner"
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
            <strong>Guest Demo Mode — Sample Data</strong>

            <p style={{ margin: "4px 0 0", fontSize: "13px" }}>
              You are viewing sample department records.
              Changes are available only to registered users.
            </p>
          </div>
        </div>
      )}

      {/* HEADER */}

      <div className="departments-header">
        <div>
          <p className="departments-subtitle">
            WORKSPACE / DEPARTMENTS
          </p>

          <h1>{pageTitle}</h1>

          <p>{pageDescription}</p>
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
          {(isAdmin || isGuest) && (
            <button
              className="add-department-btn"
              onClick={handleAdd}
              type="button"
              style={{ alignSelf: "flex-end" }}
            >
              <Plus size={18} />
              Add Department
            </button>
          )}

          {isGuest && guestNotice && (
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

      {/* ERROR */}

      {error && !showForm && (
        <div className="employee-error" role="alert">
          {error}
        </div>
      )}

      {/* SUMMARY */}

      <div className="department-summary">
        <div className="department-summary-icon">
          <Building2 size={23} />
        </div>

        <div>
          <span>
            {isManagementView
              ? "Total Departments"
              : "Assigned Department"}
          </span>

          <h2>{loading ? "..." : departments.length}</h2>
        </div>
      </div>

      {/* DEPARTMENT LIST */}

      <div className="department-list-card">
        <div className="department-list-header">
          <div>
            <h2>
              {isManagementView
                ? "All Departments"
                : "Department Details"}
            </h2>

            <p>
              {isGuest
                ? "Explore the sample department directory."
                : isManagementView
                ? "View and manage your organization departments."
                : `Your assigned department: ${
                    userDepartment || "Not assigned"
                  }`}
            </p>
          </div>

          <div className="department-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search departments..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* DEPARTMENT GRID */}

        <div className="department-grid">
          {loading ? (
            <div className="no-departments">
              Loading departments...
            </div>
          ) : filteredDepartments.length > 0 ? (
            filteredDepartments.map((item) => (
              <div
                className="department-card"
                key={item._id || item.name}
              >
                <div className="department-card-top">
                  <div className="department-card-icon">
                    <Building2 size={22} />
                  </div>

                  {isAdmin && !isGuest && (
                    <div className="department-card-actions">
                      <button
                        className="edit-btn"
                        onClick={() => handleEdit(item)}
                        title="Edit department"
                        type="button"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className="delete-btn"
                        onClick={() => handleDelete(item._id)}
                        title="Delete department"
                        type="button"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>

                <h3>{item.name}</h3>

                <p className="department-description">
                  {item.description || "No description available."}
                </p>

                <div className="department-card-divider"></div>

                <div className="department-card-details">
                  <div>
                    <Users size={16} />

                    <span>
                      {item.employees ?? 0} Employees
                    </span>
                  </div>

                  <div>
                    <UserRound size={16} />

                    <span>
                      {item.head || "Not assigned"}
                    </span>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="no-departments">
              {userDepartment
                ? "Your assigned department was not found."
                : isManagementView
                ? "No departments found."
                : "No department has been assigned to your account yet."}
            </div>
          )}
        </div>
      </div>

      {/* ADD / EDIT MODAL */}

      {isAdmin && !isGuest && showForm && (
        <div className="department-modal-overlay">
          <div className="department-modal">

            <div className="department-modal-header">
              <div>
                <h2>
                  {editingId
                    ? "Edit Department"
                    : "Add New Department"}
                </h2>

                <p>Enter department information below.</p>
              </div>

              <button
                onClick={closeForm}
                className="department-modal-close"
                type="button"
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
                    lineHeight: "1.5",
                  }}
                >
                  {error}
                </div>
              )}

              <label>Department Name</label>

              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter department name"
                required
              />

              <label>Department Head</label>

              <input
                name="head"
                value={form.head}
                onChange={handleChange}
                placeholder="Enter department head"
              />

              <label>Number of Employees</label>

              <input
                type="number"
                name="employees"
                value={form.employees}
                onChange={handleChange}
                onWheel={(e) => e.currentTarget.blur()}
                placeholder="Enter employee count"
                min="0"
                required
              />

              <label>Description</label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe this department"
                rows="3"
                required
              />

              <div className="department-modal-buttons">
                <button
                  type="button"
                  className="department-cancel-btn"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="department-save-btn"
                  disabled={saving}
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
                    ? "Update Department"
                    : "Save Department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Departments;