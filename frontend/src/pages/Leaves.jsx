import { useEffect, useState } from "react";

import {
  CalendarDays,
  Clock,
  CheckCircle,
  XCircle,
  Search,
  Users,
} from "lucide-react";

const API_URL = "http://localhost:5000/api/leaves";

const initialLeaves = [
  {
    name: "Alex Smith",
    department: "Engineering",
    leaveType: "Casual Leave",
    from: "2026-12-18",
    to: "2026-12-19",
    days: 2,
    reason: "Personal work",
    status: "Pending",
  },
  {
    name: "Emily Johnson",
    department: "Human Resources",
    leaveType: "Sick Leave",
    from: "2026-12-15",
    to: "2026-12-16",
    days: 2,
    reason: "Not feeling well",
    status: "Approved",
  },
  {
    name: "James Wilson",
    department: "Design",
    leaveType: "Annual Leave",
    from: "2026-12-22",
    to: "2026-12-25",
    days: 4,
    reason: "Family vacation",
    status: "Pending",
  },
  {
    name: "Sarah Miller",
    department: "Marketing",
    leaveType: "Casual Leave",
    from: "2026-12-10",
    to: "2026-12-11",
    days: 2,
    reason: "Personal reasons",
    status: "Rejected",
  },
];

function Leaves() {
  const [leaves, setLeaves] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch leave requests
  const fetchLeaves = async () => {
    try {
      setError("");

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Unable to fetch leave requests.");
      }

      let data = await response.json();

      // Add demo records only when database is empty
      if (data.length === 0) {
        await Promise.all(
          initialLeaves.map((leave) =>
            fetch(API_URL, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(leave),
            })
          )
        );

        const updatedResponse = await fetch(API_URL);

        if (!updatedResponse.ok) {
          throw new Error("Unable to load leave requests.");
        }

        data = await updatedResponse.json();
      }

      setLeaves(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const pending = leaves.filter(
    (item) => item.status === "Pending"
  ).length;

  const approved = leaves.filter(
    (item) => item.status === "Approved"
  ).length;

  const rejected = leaves.filter(
    (item) => item.status === "Rejected"
  ).length;

  // Approve or Reject leave request
  const updateStatus = async (id, status) => {
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update leave status.");
      }

      setLeaves((previous) =>
        previous.map((item) =>
          item._id === id ? data : item
        )
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const filteredLeaves = leaves.filter((item) => {
    const matchesSearch = `${item.name} ${item.department} ${item.leaveType}`
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || item.status === filter;

    return matchesSearch && matchesFilter;
  });

  const stats = [
    { label: "Total Requests", value: leaves.length, icon: Users, color: "purple" },
    { label: "Pending Requests", value: pending, icon: Clock, color: "orange" },
    { label: "Approved Requests", value: approved, icon: CheckCircle, color: "green" },
    { label: "Rejected Requests", value: rejected, icon: XCircle, color: "red" },
  ];

  return (
    <div className="leaves-page">
      <div className="leaves-header">
        <div>
          <p className="leaves-breadcrumb">WORKSPACE / LEAVE MANAGEMENT</p>
          <h1>Leave Management</h1>
          <p>Review employee leave requests and manage approvals.</p>
        </div>

        <div className="leaves-date">
          <CalendarDays size={18} />
          {new Date().toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </div>
      </div>

      <div className="leaves-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div className="leaves-stat-card" key={stat.label}>
              <div className={`leaves-stat-icon ${stat.color}`}>
                <Icon size={22} />
              </div>

              <div>
                <p>{stat.label}</p>
                <h2>{stat.value}</h2>
              </div>
            </div>
          );
        })}
      </div>

      <div className="leaves-table-card">
        <div className="leaves-table-header">
          <div>
            <h2>Employee Leave Requests</h2>
            <p>Manage and review all employee leave applications.</p>
          </div>

          <div className="leaves-search">
            <Search size={17} />

            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        <div className="leaves-filters">
          {["All", "Pending", "Approved", "Rejected"].map((status) => (
            <button
              key={status}
              className={filter === status ? "active" : ""}
              onClick={() => setFilter(status)}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="leaves-table-wrapper">
          <table className="leaves-table">
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>DEPARTMENT</th>
                <th>LEAVE TYPE</th>
                <th>FROM</th>
                <th>TO</th>
                <th>DAYS</th>
                <th>REASON</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="leaves-empty">
                    Loading leave requests...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="9" className="leaves-empty">
                    {error}
                  </td>
                </tr>
              ) : (
                <>
                  {filteredLeaves.map((item) => (
                    <tr key={item._id}>
                      <td><strong>{item.name}</strong></td>
                      <td>{item.department}</td>
                      <td>{item.leaveType}</td>
                      <td>{item.from}</td>
                      <td>{item.to}</td>
                      <td>{item.days}</td>
                      <td>{item.reason}</td>

                      <td>
                        <span className={`leave-status ${item.status.toLowerCase()}`}>
                          {item.status}
                        </span>
                      </td>

                      <td>
                        <div className="leave-actions">
                          <button
                            className="leave-approve-btn"
                            onClick={() => updateStatus(item._id, "Approved")}
                            disabled={item.status === "Approved"}
                          >
                            Approve
                          </button>

                          <button
                            className="leave-reject-btn"
                            onClick={() => updateStatus(item._id, "Rejected")}
                            disabled={item.status === "Rejected"}
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredLeaves.length === 0 && (
                    <tr>
                      <td colSpan="9" className="leaves-empty">
                        No leave requests found.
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