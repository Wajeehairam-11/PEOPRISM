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
} from "lucide-react";

const API_URL = "http://localhost:5000/api/departments";

function Departments() {
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    head: "",
    employees: "",
    description: "",
  });

  // Fetch departments from MongoDB
  const fetchDepartments = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Failed to fetch departments.");
      }

      const data = await response.json();
      setDepartments(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const filteredDepartments = departments.filter((department) =>
    `${department.name} ${department.head}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  // Add or update department
  const handleSubmit = async (e) => {
    e.preventDefault();

    const departmentData = {
      ...form,
      employees: Number(form.employees),
    };

    try {
      const url = editingId
        ? `${API_URL}/${editingId}`
        : API_URL;

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(departmentData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save department.");
      }

      await fetchDepartments();
      closeForm();
    } catch (err) {
      alert(err.message);
    }
  };

  // Edit department
  const handleEdit = (department) => {
    setForm({
      name: department.name,
      head: department.head,
      employees: String(department.employees),
      description: department.description,
    });

    setEditingId(department._id);
    setShowForm(true);
  };

  // Delete department
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this department?")) {
      return;
    }

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete department.");
      }

      await fetchDepartments();
    } catch (err) {
      alert(err.message);
    }
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);

    setForm({
      name: "",
      head: "",
      employees: "",
      description: "",
    });
  };

  return (
    <div className="departments-page">
      {/* HEADER */}

      <div className="departments-header">
        <div>
          <p className="departments-subtitle">
            WORKSPACE / DEPARTMENTS
          </p>

          <h1>Department Management</h1>

          <p>
            Organize teams and manage your organizational structure.
          </p>
        </div>

        <button
          className="add-department-btn"
          onClick={() => setShowForm(true)}
        >
          <Plus size={18} />
          Add Department
        </button>
      </div>

      {/* SUMMARY */}

      <div className="department-summary">
        <div className="department-summary-icon">
          <Building2 size={23} />
        </div>

        <div>
          <span>Total Departments</span>
          <h2>{departments.length}</h2>
        </div>
      </div>

      {/* DEPARTMENT LIST */}

      <div className="department-list-card">
        <div className="department-list-header">
          <div>
            <h2>All Departments</h2>
            <p>View and manage your organization departments.</p>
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

        <div className="department-grid">
          {loading ? (
            <div className="no-departments">Loading departments...</div>
          ) : error ? (
            <div className="no-departments">{error}</div>
          ) : (
            <>
              {filteredDepartments.map((department) => (
                <div className="department-card" key={department._id}>
                  <div className="department-card-top">
                    <div className="department-card-icon">
                      <Building2 size={22} />
                    </div>

                    <div className="department-card-actions">
                      <button
                        onClick={() => handleEdit(department)}
                        title="Edit department"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        onClick={() => handleDelete(department._id)}
                        title="Delete department"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <h3>{department.name}</h3>

                  <p className="department-description">
                    {department.description}
                  </p>

                  <div className="department-card-divider"></div>

                  <div className="department-card-details">
                    <div>
                      <Users size={16} />
                      <span>{department.employees} Employees</span>
                    </div>

                    <div>
                      <UserRound size={16} />
                      <span>{department.head}</span>
                    </div>
                  </div>
                </div>
              ))}

              {filteredDepartments.length === 0 && (
                <div className="no-departments">
                  No departments found.
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ADD / EDIT MODAL */}

      {showForm && (
        <div className="department-modal-overlay">
          <div className="department-modal">
            <div className="department-modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Department" : "Add New Department"}
                </h2>

                <p>Enter department information below.</p>
              </div>

              <button
                onClick={closeForm}
                className="department-modal-close"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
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
                required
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
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="department-save-btn"
                >
                  {editingId ? "Update Department" : "Save Department"}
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