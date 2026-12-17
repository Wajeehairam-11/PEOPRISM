import { useEffect, useState } from "react";

import {
  CalendarDays,
  Clock,
  CheckCircle,
  XCircle,
  Search,
  Users,
  Info,
  X,
  Plus,
  Send,
  Trash2,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useGuestData } from "../context/GuestDataContext";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API_URL = `${API_BASE_URL}/leaves`;

const initialForm = {
  leaveType: "Casual Leave",
  from: "",
  to: "",
  reason: "",
};

function Leaves() {
  const {
    user,
    isGuest,
    guestView,
    isAdmin,
    isManager,
    isEmployee,
  } = useAuth();

  const {
    leaves: guestLeaves,
    employees: guestEmployees,
  } = useGuestData();

  const [leaves, setLeaves] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [guestNotice, setGuestNotice] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState(initialForm);

  const isGuestEmployeePreview =
    isGuest && guestView === "employee";

  const isPersonalView =
    isEmployee || isGuestEmployeePreview;

  const canReviewLeaves =
    !isGuest && (isAdmin || isManager);

  const canApplyLeave =
    !isGuest && isEmployee;

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      setError("");

      if (isGuest) {
        const sampleLeaves = Array.isArray(guestLeaves)
          ? guestLeaves
          : [];

        let formattedLeaves = sampleLeaves.map((leave) => ({
          ...leave,
          name: leave.employeeName || leave.name || "Sample Employee",
        }));

        // Employee Preview: only E001 / Aarav Sharma records.
        if (isGuestEmployeePreview) {
          const previewEmployee = guestEmployees.find(
            (employee) => employee._id === "E001"
          );

          const previewName = previewEmployee
            ? previewEmployee.name ||
              `${previewEmployee.firstName || ""} ${
                previewEmployee.lastName || ""
              }`.trim()
            : "Aarav Sharma";

          formattedLeaves = formattedLeaves.filter((leave) => {
            const leaveName = (
              leave.employeeName ||
              leave.name ||
              ""
            ).trim().toLowerCase();

            const employeeId =
              leave.employeeId ||
              leave.employee?._id ||
              leave.employee;

            return (
              employeeId === "E001" ||
              employeeId === previewEmployee?._id ||
              leaveName === previewName.toLowerCase()
            );
          });
        }

        setLeaves(formattedLeaves);
        return;
      }

      const token = localStorage.getItem("peoprism_token");

      if (!token) {
        throw new Error("Session expired. Please log in again.");
      }

      const response = await fetch(API_URL, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to fetch leave requests."
        );
      }

      setLeaves(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load leave requests.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, [isGuest, guestView, user, guestLeaves, guestEmployees]);

  const calculateDays = () => {
    if (!form.from || !form.to) return 0;

    const start = new Date(`${form.from}T00:00:00`);
    const end = new Date(`${form.to}T00:00:00`);

    if (end < start) return 0;

    return Math.floor((end - start) / 86400000) + 1;
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // SUBMIT LEAVE REQUEST

  const submitLeaveRequest = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!canApplyLeave) {
      setGuestNotice(true);
      return;
    }

    const token = localStorage.getItem("peoprism_token");

    if (!token) {
      setError("Session expired. Please log in again.");
      return;
    }

    const days = calculateDays();

    if (!days) {
      setError("Please select valid leave dates.");
      return;
    }

    if (form.reason.trim().length < 5) {
      setError("Please provide a valid reason for leave.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          leaveType: form.leaveType,
          from: form.from,
          to: form.to,
          days,
          reason: form.reason.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to submit leave request."
        );
      }

      setMessage("Leave request submitted successfully!");

      setForm(initialForm);
      setShowForm(false);

      await fetchLeaves();
    } catch (err) {
      setError(err.message || "Unable to submit leave request.");
    } finally {
      setSubmitting(false);
    }
  };

  // APPROVE / REJECT LEAVE

  const updateStatus = async (id, status) => {
    if (!canReviewLeaves) return;

    try {
      setError("");
      setMessage("");

      const token = localStorage.getItem("peoprism_token");

      if (!token) {
        throw new Error("Session expired. Please log in again.");
      }

      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update leave status."
        );
      }

      setLeaves((previous) =>
        previous.map((item) =>
          item._id === id ? data : item
        )
      );

      setMessage(
        `Leave request ${status.toLowerCase()} successfully.`
      );
    } catch (err) {
      setError(err.message || "Unable to update leave status.");
    }
  };

  // CANCEL EMPLOYEE REQUEST

  const cancelRequest = async (id) => {
    if (!canApplyLeave) return;

    if (
      !window.confirm(
        "Are you sure you want to cancel this leave request?"
      )
    ) {
      return;
    }

    try {
      setError("");
      setMessage("");

      const token = localStorage.getItem("peoprism_token");

      if (!token) {
        throw new Error("Session expired. Please log in again.");
      }

      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to cancel leave request."
        );
      }

      setLeaves((previous) =>
        previous.filter((item) => item._id !== id)
      );

      setMessage("Leave request cancelled successfully.");
    } catch (err) {
      setError(err.message || "Unable to cancel leave request.");
    }
  };

  // STATISTICS

  const pending = leaves.filter(
    (item) => item.status === "Pending"
  ).length;

  const approved = leaves.filter(
    (item) => item.status === "Approved"
  ).length;

  const rejected = leaves.filter(
    (item) => item.status === "Rejected"
  ).length;

  const filteredLeaves = leaves.filter((item) => {
    const employeeName =
      item.name || item.employeeName || "";

    const matchesSearch = `${employeeName} ${
      item.department || ""
    } ${item.leaveType || ""}`
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || item.status === filter;

    return matchesSearch && matchesFilter;
  });

  const stats = [
    {
      label: isPersonalView ? "My Requests" : "Total Requests",
      value: leaves.length,
      icon: Users,
      color: "purple",
    },
    {
      label: "Pending Requests",
      value: pending,
      icon: Clock,
      color: "orange",
    },
    {
      label: "Approved Requests",
      value: approved,
      icon: CheckCircle,
      color: "green",
    },
    {
      label: "Rejected Requests",
      value: rejected,
      icon: XCircle,
      color: "red",
    },
  ];

  const totalColumns =
    (isPersonalView ? 0 : 1) +
    6 +
    (canReviewLeaves || canApplyLeave ? 1 : 0);

  return (
    <div className="leaves-page">

      {/* GUEST BANNER */}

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
            border: "1px solid #A8DDD2",
            color: "#075E63",
          }}
        >
          <Info size={20} />

          <div>
            <strong>Guest Demo Mode — Sample Data</strong>

            <p style={{ margin: "4px 0 0", fontSize: "13px" }}>
              {isGuestEmployeePreview
                ? "You are viewing sample leave records for Aarav Sharma."
                : "You are viewing sample employee leave requests in read-only mode."}
            </p>
          </div>
        </div>
      )}

      {/* HEADER */}

      <div className="leaves-header">
        <div>
          <p className="leaves-breadcrumb">
            WORKSPACE / LEAVE MANAGEMENT
          </p>

          <h1>
            {isPersonalView ? "My Leaves" : "Leave Management"}
          </h1>

          <p>
            {isPersonalView
              ? "Apply for leave and track your request status."
              : "Review employee leave requests and manage approvals."}
          </p>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-end",
            gap: "12px",
          }}
        >
          <div className="leaves-date">
            <CalendarDays size={18} />

            {new Date().toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </div>

          {canApplyLeave && (
            <button
              type="button"
              onClick={() => {
                setShowForm((previous) => !previous);
                setError("");
                setMessage("");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "11px 18px",
                border: "none",
                borderRadius: "10px",
                background: "#075E63",
                color: "#FFFFFF",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              {showForm ? <X size={17} /> : <Plus size={17} />}

              {showForm ? "Close Form" : "Send Leave Request"}
            </button>
          )}
        </div>
      </div>

      {/* GUEST RESTRICTION */}

      {guestNotice && isGuest && (
        <div className="settings-message">
          Guest users cannot submit leave requests.

          <button
            type="button"
            onClick={() => setGuestNotice(false)}
            style={{
              marginLeft: "12px",
              cursor: "pointer",
            }}
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* SUCCESS MESSAGE */}

      {message && (
        <div
          style={{
            padding: "12px 16px",
            marginBottom: "16px",
            borderRadius: "10px",
            background: "#DDF2EF",
            color: "#075E63",
          }}
        >
          {message}
        </div>
      )}

      {/* ERROR MESSAGE */}

      {error && (
        <div
          role="alert"
          style={{
            padding: "12px 16px",
            marginBottom: "16px",
            borderRadius: "10px",
            background: "#FDECEC",
            color: "#B42318",
          }}
        >
          {error}
        </div>
      )}

      {/* NEW LEAVE FORM */}

      {canApplyLeave && showForm && (
        <div
          className="leaves-table-card"
          style={{
            padding: "24px",
            marginBottom: "24px",
          }}
        >
          <div className="leaves-table-header">
            <div>
              <h2>New Leave Application</h2>

              <p>
                Fill in the details to submit your leave request.
              </p>
            </div>
          </div>

          <form onSubmit={submitLeaveRequest}>
            <div className="settings-form-grid">

              <label>
                Leave Type

                <select
                  name="leaveType"
                  value={form.leaveType}
                  onChange={handleFormChange}
                  required
                  style={{
                    width: "100%",
                    minHeight: "46px",
                    boxSizing: "border-box",
                    padding: "12px 14px",
                    borderRadius: "9px",
                    border: "1px solid #D5E3E1",
                    fontSize: "14px",
                    cursor: "pointer",
                    background: "#FFFFFF",
                  }}
                >
                  <option>Casual Leave</option>
                  <option>Sick Leave</option>
                  <option>Annual Leave</option>
                  <option>Emergency Leave</option>
                  <option>Unpaid Leave</option>
                </select>
              </label>

              <label>
                From Date

                <input
                  type="date"
                  name="from"
                  value={form.from}
                  onChange={handleFormChange}
                  min={new Date().toLocaleDateString("en-CA")}
                  required
                />
              </label>

              <label>
                To Date

                <input
                  type="date"
                  name="to"
                  value={form.to}
                  onChange={handleFormChange}
                  min={
                    form.from ||
                    new Date().toLocaleDateString("en-CA")
                  }
                  required
                />
              </label>

              <label>
                Total Days

                <input
                  value={calculateDays() || ""}
                  placeholder="Automatically calculated"
                  readOnly
                />
              </label>

              <label style={{ gridColumn: "1 / -1" }}>
                Reason for Leave

                <textarea
                  name="reason"
                  value={form.reason}
                  onChange={handleFormChange}
                  placeholder="Explain why you need leave..."
                  rows="4"
                  maxLength="500"
                  required
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "12px",
                    borderRadius: "9px",
                    border: "1px solid #D5E3E1",
                    resize: "vertical",
                  }}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginTop: "20px",
                padding: "12px 20px",
                border: "none",
                borderRadius: "10px",
                background: "#075E63",
                color: "#FFFFFF",
                cursor: submitting ? "not-allowed" : "pointer",
                opacity: submitting ? 0.7 : 1,
                fontWeight: 600,
              }}
            >
              <Send size={16} />

              {submitting ? "Submitting..." : "Submit Request"}
            </button>
          </form>
        </div>
      )}

      {/* STATISTICS */}

      <div className="leaves-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              className="leaves-stat-card"
              key={stat.label}
            >
              <div className={`leaves-stat-icon ${stat.color}`}>
                <Icon size={22} />
              </div>

              <div>
                <p>{stat.label}</p>
                <h2>{loading ? "..." : stat.value}</h2>
              </div>
            </div>
          );
        })}
      </div>

      {/* LEAVE REQUESTS TABLE */}

      <div className="leaves-table-card">
        <div className="leaves-table-header">
          <div>
            <h2>
              {isPersonalView
                ? "My Leave Requests"
                : "Employee Leave Requests"}
            </h2>

            <p>
              {isPersonalView
                ? "Track the status of your leave applications."
                : "Review and manage employee leave applications."}
            </p>
          </div>

          <div className="leaves-search">
            <Search size={17} />

            <input
              type="text"
              placeholder={
                isPersonalView
                  ? "Search leave requests..."
                  : "Search employees..."
              }
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {/* FILTERS */}

        <div className="leaves-filters">
          {["All", "Pending", "Approved", "Rejected"].map(
            (status) => (
              <button
                type="button"
                key={status}
                className={filter === status ? "active" : ""}
                onClick={() => setFilter(status)}
              >
                {status}
              </button>
            )
          )}
        </div>

        {/* TABLE */}

        <div className="leaves-table-wrapper">
          <table className="leaves-table">
            <thead>
              <tr>
                {!isPersonalView && <th>EMPLOYEE</th>}
                <th>LEAVE TYPE</th>
                <th>FROM</th>
                <th>TO</th>
                <th>DAYS</th>
                <th>REASON</th>
                <th>STATUS</th>

                {(canReviewLeaves || canApplyLeave) && (
                  <th>ACTIONS</th>
                )}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={totalColumns}
                    className="leaves-empty"
                  >
                    Loading leave requests...
                  </td>
                </tr>
              ) : error && leaves.length === 0 ? (
                <tr>
                  <td
                    colSpan={totalColumns}
                    className="leaves-empty"
                  >
                    {error}
                  </td>
                </tr>
              ) : (
                <>
                  {filteredLeaves.map((item) => (
                    <tr key={item._id}>
                      {!isPersonalView && (
                        <td>
                          <strong>
                            {item.name || item.employeeName}
                          </strong>

                          <br />

                          <small>{item.department}</small>
                        </td>
                      )}

                      <td>{item.leaveType}</td>
                      <td>{item.from}</td>
                      <td>{item.to}</td>
                      <td>{item.days}</td>
                      <td>{item.reason}</td>

                      <td>
                        <span
                          className={`leave-status ${
                            (item.status || "Pending").toLowerCase()
                          }`}
                        >
                          {item.status || "Pending"}
                        </span>
                      </td>

                      {canReviewLeaves && (
                        <td>
                          {item.status === "Pending" ? (
                            <div className="leave-actions">
                              <button
                                type="button"
                                className="leave-approve-btn"
                                onClick={() =>
                                  updateStatus(item._id, "Approved")
                                }
                              >
                                Approve
                              </button>

                              <button
                                type="button"
                                className="leave-reject-btn"
                                onClick={() =>
                                  updateStatus(item._id, "Rejected")
                                }
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span
                              style={{
                                fontSize: "12px",
                                color: "#64748B",
                              }}
                            >
                              Processed
                            </span>
                          )}
                        </td>
                      )}

                      {canApplyLeave && (
                        <td>
                          {item.status === "Pending" ? (
                            <button
                              type="button"
                              onClick={() =>
                                cancelRequest(item._id)
                              }
                              style={{
                                border: "none",
                                background: "#FDECEC",
                                color: "#B42318",
                                padding: "8px",
                                borderRadius: "8px",
                                cursor: "pointer",
                              }}
                              title="Cancel request"
                            >
                              <Trash2 size={16} />
                            </button>
                          ) : (
                            <span
                              style={{
                                fontSize: "12px",
                                color: "#64748B",
                              }}
                            >
                              No action
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}

                  {filteredLeaves.length === 0 && (
                    <tr>
                      <td
                        colSpan={totalColumns}
                        className="leaves-empty"
                      >
                        {isPersonalView
                          ? "You have not submitted any leave requests yet."
                          : "No leave requests found."}
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default Leaves;