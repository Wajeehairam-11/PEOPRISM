import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

const AuthContext = createContext();

const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

const API_URL = `${API_BASE_URL}/auth`;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isGuest, setIsGuest] = useState(false);
  const [guestView, setGuestView] = useState(null);
  const [loading, setLoading] = useState(true);

  // RESTORE EXISTING LOGIN SESSION
  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem("peoprism_token");

      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Session expired.");
        }

        setUser(data.user);
        setIsGuest(false);
        setGuestView(null);
      } catch (error) {
        console.error("Session Restore Error:", error);
        localStorage.removeItem("peoprism_token");

        setUser(null);
        setIsGuest(false);
        setGuestView(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  // LOGIN
  const login = async (email, password, role) => {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password, role }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Login failed.");
    }

    localStorage.setItem("peoprism_token", data.token);
    setUser(data.user);
    setIsGuest(false);
    setGuestView(null);

    return data;
  };

  // EMPLOYEE SIGNUP
  const signup = async (name, email, password) => {
    const response = await fetch(`${API_URL}/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, email, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Signup failed.");
    }

    localStorage.setItem("peoprism_token", data.token);
    setUser(data.user);
    setIsGuest(false);
    setGuestView(null);

    return data;
  };

  // NEW COMPANY REGISTRATION
  const registerCompany = async ({
    companyName,
    companyEmail,
    companyPhone,
    companyAddress,
    name,
    email,
    password,
  }) => {
    const response = await fetch(`${API_URL}/register-company`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        companyName,
        companyEmail,
        companyPhone,
        companyAddress,
        name,
        email,
        password,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Company registration failed."
      );
    }

    localStorage.setItem("peoprism_token", data.token);
    setUser(data.user);
    setIsGuest(false);
    setGuestView(null);

    return data;
  };

  // CHECK FIRST ADMIN SETUP STATUS
  const checkAdminSetup = async () => {
    const response = await fetch(`${API_URL}/admin-setup-status`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to check Admin setup.");
    }

    return data.available;
  };

  // CREATE FIRST ADMIN (LEGACY)
  const setupAdmin = async (name, email, password, setupSecret) => {
    const response = await fetch(`${API_URL}/setup-admin`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        email,
        password,
        setupSecret,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Admin setup failed.");
    }

    return data;
  };

  // ADMIN CREATES MANAGER
  const createManager = async (name, email, password, department) => {
    const token = localStorage.getItem("peoprism_token");

    const response = await fetch(`${API_URL}/create-manager`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name,
        email,
        password,
        department,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Manager creation failed.");
    }

    return data;
  };

  // UPDATE MY PROFILE
  const updateAccountProfile = async ({
    name,
    email,
    phone,
  }) => {
    if (isGuest) {
      throw new Error(
        "Guest users cannot update profile details."
      );
    }

    const token = localStorage.getItem("peoprism_token");

    if (!token) {
      throw new Error("Session expired. Please login again.");
    }

    const response = await fetch(`${API_URL}/profile`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name,
        email,
        phone,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to update profile."
      );
    }

    // Update AuthContext immediately.
    // Dashboard, Sidebar and other components get latest details.
    setUser(data.user);

    return data.user;
  };

  // GUEST MODE
  const enterGuestMode = (view = "management") => {
    localStorage.removeItem("peoprism_token");

    setUser(null);
    setIsGuest(true);
    setGuestView(
      view === "employee" ? "employee" : "management"
    );
  };

  // SWITCH GUEST PREVIEW
  const switchGuestView = (view) => {
    if (!isGuest) return;

    if (view !== "management" && view !== "employee") {
      return;
    }

    setGuestView(view);
  };

  // LOGOUT
  const logout = () => {
    localStorage.removeItem("peoprism_token");

    setUser(null);
    setIsGuest(false);
    setGuestView(null);
  };

  // ROLE INFORMATION
  const role = user?.role || null;
  const department = user?.department || "";

  const isAdmin = role === "Admin";
  const isManager = role === "Manager";
  const isEmployee = role === "Employee";

  // PERMISSIONS
  const canManageEmployees = isAdmin || isManager;
  const canManageOrganization = isAdmin;
  const canViewAllEmployees = isAdmin;
  const canManageDepartment = isManager;
  const isAdminOrManager = isAdmin || isManager;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        department,

        isGuest,
        guestView,
        loading,
        isAuthenticated: !!user,

        isAdmin,
        isManager,
        isEmployee,
        isAdminOrManager,

        canManageEmployees,
        canManageOrganization,
        canViewAllEmployees,
        canManageDepartment,

        login,
        signup,
        registerCompany,
        setupAdmin,
        checkAdminSetup,
        createManager,
        updateAccountProfile,
        logout,
        enterGuestMode,
        switchGuestView,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
