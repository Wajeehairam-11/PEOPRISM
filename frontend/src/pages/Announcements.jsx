import { useEffect, useState } from "react";
import {
  Megaphone,
  Plus,
  Search,
  Trash2,
  X,
  CalendarDays,
  Pin,
  Info,
  AlertCircle,
  PartyPopper,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "./Announcements.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

const sampleAnnouncements = [
  {
    _id: "demo-1",
    title: "Welcome to PEOPRISM",
    message:
      "Welcome to our employee workspace. Stay connected with company updates and announcements.",
    category: "General",
    priority: "Normal",
    createdAt: new Date().toISOString(),
    author: "Admin",
  },
  {
    _id: "demo-2",
    title: "Attendance Reminder",
    message:
      "All employees are requested to mark their attendance regularly.",
    category: "Important",
    priority: "High",
    createdAt: new Date().toISOString(),
    author: "HR Team",
  },
  {
    _id: "demo-3",
    title: "Team Collaboration",
    message:
      "Let's continue working together and making progress as a team.",
    category: "Event",
    priority: "Normal",
    createdAt: new Date().toISOString(),
    author: "Management",
  },
];

function Announcements() {
  const { user, role, isGuest } = useAuth();

  const canManage =
    !isGuest && (role === "Admin" || role === "Manager");

  const [announcements, setAnnouncements] = useState(
    isGuest ? sampleAnnouncements : []
  );

  const [loading, setLoading] = useState(!isGuest);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    title: "",
    message: "",
    category: "General",
    priority: "Normal",
  });

  const token = localStorage.getItem("peoprism_token");

  const fetchAnnouncements = async () => {
    if (isGuest) {
      setAnnouncements(sampleAnnouncements);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_BASE_URL}/announcements`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load announcements."
        );
      }

      setAnnouncements(
        Array.isArray(data)
          ? data
          : data.announcements || data.data || []
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, [isGuest]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isGuest) {
      setNotice(
        "Creating announcements is available for registered users only."
      );
      return;
    }

    try {
      setError("");
      setNotice("");

      const response = await fetch(
        `${API_BASE_URL}/announcements`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ...form,
            author: user?.name || "Admin",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to create announcement."
        );
      }

      setShowModal(false);

      setForm({
        title: "",
        message: "",
        category: "General",
        priority: "Normal",
      });

      setNotice("Announcement published successfully!");

      await fetchAnnouncements();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!canManage) return;

    if (!window.confirm("Delete this announcement?")) {
      return;
    }

    try {
      setError("");
      setNotice("");

      const response = await fetch(
        `${API_BASE_URL}/announcements/${id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to delete announcement."
        );
      }

      setNotice("Announcement deleted successfully!");

      await fetchAnnouncements();
    } catch (err) {
      setError(err.message);
    }
  };

  const filteredAnnouncements = announcements.filter((item) => {
    const query = search.toLowerCase();

    return (
      item.title?.toLowerCase().includes(query) ||
      item.message?.toLowerCase().includes(query) ||
      item.category?.toLowerCase().includes(query)
    );
  });

  const getCategoryIcon = (category) => {
    if (category === "Important") return AlertCircle;
    if (category === "Event") return PartyPopper;
    return Info;
  };

  const getCategoryClass = (category) => {
    if (category === "Important") return "important";
    if (category === "Event") return "event";
    return "general";
  };

  const formatDate = (date) => {
    if (!date) return "Recently published";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="page-container announcements-page">

      {/* PAGE HEADER */}
      <div className="announcements-header">
        <div className="announcements-heading">

          <div className="announcements-title-icon">
            <Megaphone size={25} />
          </div>

          <div>
            <h1>Announcements</h1>
            <p>
              Stay updated with the latest company news and notices.
            </p>
          </div>

        </div>

        {canManage && (
          <button
            className="announcement-create-btn"
            type="button"
            onClick={() => {
              setError("");
              setShowModal(true);
            }}
          >
            <Plus size={19} />
            Create Announcement
          </button>
        )}
      </div>

      {/* GUEST NOTICE */}
      {isGuest && (
        <div className="announcement-guest-banner">
          <Info size={19} />
          <span>
            Guest Demo Mode — You are viewing sample announcements.
          </span>
        </div>
      )}

      {/* SUCCESS NOTICE */}
      {notice && (
        <div className="announcement-alert success" role="status">
          <Info size={18} />
          {notice}
          <button onClick={() => setNotice("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* ERROR NOTICE */}
      {error && (
        <div className="announcement-alert error" role="alert">
          <AlertCircle size={18} />
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* ANNOUNCEMENT TOOLBAR */}
      <div className="announcements-toolbar">

        <div className="announcement-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="Search announcements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {search && (
            <button onClick={() => setSearch("")}>
              <X size={16} />
            </button>
          )}
        </div>

        <span className="announcement-count">
          {filteredAnnouncements.length}{" "}
          {filteredAnnouncements.length === 1
            ? "Announcement"
            : "Announcements"}
        </span>

      </div>

      {/* LOADING */}
      {loading ? (
        <div className="announcement-empty">
          <div className="announcement-loader"></div>
          <h3>Loading announcements...</h3>
          <p>Please wait while we fetch the latest updates.</p>
        </div>
      ) : filteredAnnouncements.length === 0 ? (

        /* EMPTY STATE */
        <div className="announcement-empty">

          <div className="announcement-empty-icon">
            <Megaphone size={35} />
          </div>

          <h3>
            {search
              ? "No announcements found"
              : "No announcements yet"}
          </h3>

          <p>
            {search
              ? "Try searching with a different keyword."
              : "New company updates will appear here."}
          </p>

        </div>

      ) : (

        /* ANNOUNCEMENT CARDS */
        <div className="announcements-grid">

          {filteredAnnouncements.map((item) => {
            const CategoryIcon = getCategoryIcon(item.category);
            const categoryClass = getCategoryClass(item.category);

            return (
              <article
                className="announcement-card"
                key={item._id}
              >

                <div className="announcement-card-top">

                  <span
                    className={`announcement-category ${categoryClass}`}
                  >
                    <CategoryIcon size={15} />
                    {item.category || "General"}
                  </span>

                  {canManage &&
                    !String(item._id).startsWith("demo-") && (
                      <button
                        className="announcement-delete-btn"
                        type="button"
                        onClick={() => handleDelete(item._id)}
                        title="Delete announcement"
                        aria-label="Delete announcement"
                      >
                        <Trash2 size={17} />
                      </button>
                    )}

                </div>

                <h3 className="announcement-card-title">
                  {item.title}
                </h3>

                <p className="announcement-card-message">
                  {item.message}
                </p>

                {item.priority === "High" && (
                  <div className="announcement-priority">
                    <Pin size={15} />
                    High Priority
                  </div>
                )}

                <div className="announcement-card-footer">

                  <span>
                    <CalendarDays size={14} />
                    {formatDate(item.createdAt)}
                  </span>

                  <span className="announcement-author">
                    By {item.author || item.createdBy?.name || "Management"}
                  </span>

                </div>

              </article>
            );
          })}

        </div>
      )}

      {/* CREATE ANNOUNCEMENT MODAL */}
      {showModal && (
        <div
          className="announcement-modal-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowModal(false);
            }
          }}
        >

          <form
            className="announcement-modal"
            onSubmit={handleSubmit}
          >

            <div className="announcement-modal-header">

              <div>
                <div className="announcement-modal-icon">
                  <Megaphone size={21} />
                </div>

                <h2>New Announcement</h2>

                <p>
                  Share an update with your organization.
                </p>
              </div>

              <button
                type="button"
                className="announcement-modal-close"
                onClick={() => setShowModal(false)}
              >
                <X size={20} />
              </button>

            </div>

            <div className="announcement-form-group">
              <label>Announcement Title</label>

              <input
                required
                maxLength={120}
                value={form.title}
                onChange={(e) =>
                  setForm({ ...form, title: e.target.value })
                }
                placeholder="Enter announcement title"
              />
            </div>

            <div className="announcement-form-group">
              <label>Message</label>

              <textarea
                required
                rows={5}
                maxLength={3000}
                value={form.message}
                onChange={(e) =>
                  setForm({ ...form, message: e.target.value })
                }
                placeholder="Write your announcement..."
              />
            </div>

            <div className="announcement-form-row">

              <div className="announcement-form-group">
                <label>Category</label>

                <select
                  value={form.category}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      category: e.target.value,
                    })
                  }
                >
                  <option value="General">General</option>
                  <option value="Important">Important</option>
                  <option value="Event">Event</option>
                </select>
              </div>

              <div className="announcement-form-group">
                <label>Priority</label>

                <select
                  value={form.priority}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      priority: e.target.value,
                    })
                  }
                >
                  <option value="Normal">Normal</option>
                  <option value="High">High</option>
                </select>
              </div>

            </div>

            <div className="announcement-modal-actions">

              <button
                type="button"
                className="announcement-cancel-btn"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="announcement-publish-btn"
              >
                <Megaphone size={17} />
                Publish Announcement
              </button>

            </div>

          </form>

        </div>
      )}

    </div>
  );
}

export default Announcements;