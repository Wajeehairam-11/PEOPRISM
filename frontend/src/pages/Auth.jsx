import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Auth() {
  const navigate = useNavigate();

  const {
    login,
    signup,
    setupAdmin,
    checkAdminSetup,
    enterGuestMode,
  } = useAuth();

  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState("Employee");
  const [signupType, setSignupType] = useState("Employee");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [setupSecret, setSetupSecret] = useState("");

  const [adminSetupAvailable, setAdminSetupAvailable] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // CHECK ADMIN SETUP WHEN ADMIN IS SELECTED
  useEffect(() => {
    if (isLogin || signupType !== "Admin") return;

    const checkStatus = async () => {
      setCheckingAdmin(true);
      setError("");

      try {
        const available = await checkAdminSetup();
        setAdminSetupAvailable(available);
      } catch (err) {
        setError(err.message);
      } finally {
        setCheckingAdmin(false);
      }
    };

    checkStatus();
  }, [isLogin, signupType]);

  // FORM SUBMIT
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password, role);
        navigate("/");
        return;
      }

      if (signupType === "Employee") {
        await signup(name, email, password);
        navigate("/");
        return;
      }

      if (signupType === "Admin") {
        if (!adminSetupAvailable) {
          throw new Error(
            "First Admin setup is already complete. Please use Admin / Manager Login."
          );
        }

        await setupAdmin(name, email, password, setupSecret);

        setMessage("Admin account created successfully. Please login.");
        setIsLogin(true);
        setRole("AdminManager");
        setPassword("");
        setSetupSecret("");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // GUEST PREVIEW
  const handleGuest = (view) => {
    enterGuestMode(view);
    navigate("/");
  };

  // SELECT SIGNUP TYPE
  const handleSignupType = (value) => {
    setSignupType(value);
    setError("");
    setMessage("");
    setSetupSecret("");
  };

  const selectStyle = {
    width: "100%",
    padding: "12px 14px",
    border: "1px solid #A8DDD2",
    borderRadius: "10px",
    background: "#FFFFFF",
    color: "#075E63",
    fontSize: "14px",
    outlineColor: "#00C9C8",
    cursor: "pointer",
  };

  const guestButtonStyle = {
    width: "100%",
    padding: "13px 14px",
    border: "1px solid #A8DDD2",
    borderRadius: "10px",
    background: "#FFFFFF",
    color: "#075E63",
    cursor: "pointer",
    textAlign: "left",
    transition: "all 0.2s ease",
  };

  return (
    <div className="auth-page">
      <div className="auth-card">

        <div className="auth-brand">
          <img
  src="/peoprism-icon-512.png"
  alt="PEOPRISM Logo"
  className="auth-logo"
  style={{
    width: "76px",
    height: "76px",
    objectFit: "cover",
    borderRadius: "18px",
    display: "block",
    margin: "0 auto 12px",
  }}
/>
          <h1>PEOPRISM</h1>
          <p>People First. Progress Always.</p>
        </div>

        <div className="auth-heading">
          <h2>{isLogin ? "Welcome Back!" : "Create Your Account"}</h2>
          <p>
            {isLogin
              ? "Sign in to access your PEOPRISM workspace."
              : "Start your journey with PEOPRISM."}
          </p>
        </div>

        {/* LOGIN / SIGNUP TABS */}
        <div className="auth-tabs">
          <button
            type="button"
            className={isLogin ? "active" : ""}
            onClick={() => {
              setIsLogin(true);
              setError("");
              setMessage("");
            }}
          >
            Login
          </button>

          <button
            type="button"
            className={!isLogin ? "active" : ""}
            onClick={() => {
              setIsLogin(false);
              setSignupType("Employee");
              setError("");
              setMessage("");
            }}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">

          {/* LOGIN ROLE */}
          {isLogin && (
            <div className="auth-field">
              <label>Login As</label>

              <select
                style={selectStyle}
                value={role}
                onChange={(e) => {
                  setRole(e.target.value);
                  setError("");
                  setMessage("");
                }}
                required
              >
                <option value="Employee">Employee</option>
                <option value="AdminManager">Admin / Manager</option>
              </select>
            </div>
          )}

          {/* SIGNUP ACCOUNT TYPE */}
          {!isLogin && (
            <>
              <div className="auth-field">
                <label>Account Type</label>

                <select
                  style={selectStyle}
                  value={signupType}
                  onChange={(e) => handleSignupType(e.target.value)}
                  required
                >
                  <option value="Employee">Employee</option>
                  <option value="Admin">Admin</option>
                </select>
              </div>

              {signupType === "Admin" && (
                <div
                  style={{
                    padding: "12px",
                    borderRadius: "10px",
                    background: "#EDF7F6",
                    border: "1px solid #A8DDD2",
                    color: "#075E63",
                    fontSize: "13px",
                    lineHeight: "1.6",
                  }}
                >
                  {checkingAdmin ? (
                    "Checking Admin setup..."
                  ) : adminSetupAvailable ? (
                    "First Admin setup is available. Create the initial Admin account using your authorized setup key."
                  ) : (
                    <>
                      <strong>Admin setup already completed.</strong>
                      <br />
                      An Admin account already exists. Please use Admin /
                      Manager Login. Additional accounts must be managed by
                      an existing Admin.
                    </>
                  )}
                </div>
              )}

              <div className="auth-field">
                <label>Full Name</label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          {/* EMAIL */}
          <div className="auth-field">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {/* PASSWORD */}
          <div className="auth-field">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={!isLogin && signupType === "Admin" ? 8 : 6}
              required
            />
          </div>

          {/* FIRST ADMIN SETUP KEY */}
          {!isLogin && signupType === "Admin" && adminSetupAvailable && (
            <div className="auth-field">
              <label>Admin Setup Key</label>
              <input
                type="password"
                placeholder="Enter authorized setup key"
                value={setupSecret}
                onChange={(e) => setSetupSecret(e.target.value)}
                required
              />
            </div>
          )}

          {!isLogin && signupType === "Employee" && (
            <p style={{ fontSize: "12px", color: "#71858A", margin: 0 }}>
              Employee signup is available only when your Admin has already
              added your employee record.
            </p>
          )}

          {error && <p className="auth-error">{error}</p>}

          {message && (
            <p
              style={{
                color: "#087F62",
                fontSize: "13px",
                margin: 0,
              }}
            >
              {message}
            </p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={
              loading ||
              checkingAdmin ||
              (!isLogin &&
                signupType === "Admin" &&
                !adminSetupAvailable)
            }
          >
            {loading
              ? "Please wait..."
              : isLogin
              ? "Login"
              : signupType === "Admin"
              ? "Create Admin Account"
              : "Create Employee Account"}
          </button>
        </form>

        <div className="auth-divider">
          <span>OR</span>
        </div>

        {/* GUEST PREVIEW OPTIONS */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}
        >
          <button
            type="button"
            style={guestButtonStyle}
            onClick={() => handleGuest("management")}
          >
            <strong style={{ display: "block", fontSize: "14px" }}>
              Explore Management Preview →
            </strong>
            <span
              style={{
                display: "block",
                marginTop: "4px",
                fontSize: "12px",
                color: "#71858A",
              }}
            >
              Explore the Admin and Manager workspace.
            </span>
          </button>

          <button
            type="button"
            style={guestButtonStyle}
            onClick={() => handleGuest("employee")}
          >
            <strong style={{ display: "block", fontSize: "14px" }}>
              Explore Employee Preview →
            </strong>
            <span
              style={{
                display: "block",
                marginTop: "4px",
                fontSize: "12px",
                color: "#71858A",
              }}
            >
              Explore the personal employee workspace.
            </span>
          </button>
        </div>

        <p className="auth-footer">
          {isLogin
            ? "Don't have an account? "
            : "Already have an account? "}

          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin);
              setRole("Employee");
              setSignupType("Employee");
              setError("");
              setMessage("");
            }}
          >
            {isLogin ? "Sign Up" : "Login"}
          </button>
        </p>

      </div>
    </div>
  );
}

export default Auth;