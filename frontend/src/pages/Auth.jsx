import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

function Auth() {
  const navigate = useNavigate();

  const {
    login,
    signup,
    registerCompany,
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

  const [companyName, setCompanyName] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [companyPhone, setCompanyPhone] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");

  const [adminSetupAvailable, setAdminSetupAvailable] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // FORGOT PASSWORD STATES
  const [forgotMode, setForgotMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  // OTP TIMER AND SPAM REMINDER
  const [showSpamReminder, setShowSpamReminder] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [otpSendCount, setOtpSendCount] = useState(0);

  // SPAM REMINDER AFTER 7 SECONDS
  useEffect(() => {
    if (!otpSent || otpSendCount === 0) return;

    setShowSpamReminder(false);

    const timer = setTimeout(() => {
      setShowSpamReminder(true);
    }, 7000);

    return () => clearTimeout(timer);
  }, [otpSent, otpSendCount]);

  // 60-SECOND RESEND COUNTDOWN
  useEffect(() => {
    if (!otpSent || resendSeconds <= 0) return;

    const timer = setInterval(() => {
      setResendSeconds((prev) => Math.max(prev - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [otpSent, resendSeconds]);

  // CHECK ADMIN SETUP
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

  // LOGIN / SIGNUP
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

      if (signupType === "Company") {
        await registerCompany({
          companyName,
          companyEmail,
          companyPhone,
          companyAddress,
          name,
          email,
          password,
        });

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

  // SEND / RESEND OTP
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();

    setError("");
    setMessage("");
    setShowSpamReminder(false);
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: resetEmail.trim().toLowerCase(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send OTP.");
      }

      setOtpSent(true);
      setOtp("");
      setResendSeconds(60);
      setOtpSendCount((prev) => prev + 1);

      setMessage(
        "OTP sent successfully! Please check your registered email."
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // RESET PASSWORD
  const handleResetPassword = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 128) {
      setError("Password must contain 8–128 characters.");
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/auth/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: resetEmail.trim().toLowerCase(),
          otp,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to reset password.");
      }

      setMessage(
        "Password reset successfully! Please login with your new password."
      );

      setForgotMode(false);
      setOtpSent(false);
      setShowSpamReminder(false);
      setResendSeconds(0);
      setIsLogin(true);
      setEmail(resetEmail);
      setPassword("");

      setOtp("");
      setNewPassword("");
      setConfirmNewPassword("");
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
    boxSizing: "border-box",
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

  // FORGOT PASSWORD SCREEN
  if (forgotMode) {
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
            <h2>Forgot Password?</h2>

            <p>
              {otpSent
                ? "Enter the OTP sent to your registered email."
                : "Enter your registered email to receive a password reset OTP."}
            </p>
          </div>

          {!otpSent ? (
            <form onSubmit={handleSendOtp} className="auth-form">
              <div className="auth-field">
                <label>Email Address</label>

                <input
                  type="email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Enter your registered email"
                  maxLength={254}
                  required
                />
              </div>

              {error && <p className="auth-error">{error}</p>}

              {message && (
                <p style={{ color: "#087F62", fontSize: "13px" }}>
                  {message}
                </p>
              )}

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? "Sending OTP..." : "Send OTP"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="auth-form">
              <div className="auth-field">
                <label>6-Digit OTP</label>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="Enter OTP"
                  required
                />
              </div>

              {/* SPAM / JUNK REMINDER */}
              {showSpamReminder && (
                <div
                  style={{
                    padding: "12px 14px",
                    marginTop: "-5px",
                    marginBottom: "5px",
                    borderRadius: "10px",
                    background: "#EDF7F6",
                    border: "1px solid #A8DDD2",
                    color: "#075E63",
                    fontSize: "13px",
                    lineHeight: "1.6",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "8px",
                  }}
                >
                  <span style={{ fontSize: "17px" }}>📩</span>

                  <span>
                    <strong>Didn't receive the OTP?</strong>
                    <br />
                    Please check your Spam or Junk folder.
                  </span>
                </div>
              )}

              {/* RESEND OTP TIMER */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  margin: "5px 0 12px",
                  fontSize: "13px",
                  color: "#71858A",
                  gap: "5px",
                  flexWrap: "wrap",
                }}
              >
                {resendSeconds > 0 ? (
                  <span>
                    Resend OTP available in{" "}
                    <strong style={{ color: "#075E63" }}>
                      00:{String(resendSeconds).padStart(2, "0")}
                    </strong>
                  </span>
                ) : (
                  <span>You can request a new OTP now.</span>
                )}
              </div>

              <button
                type="button"
                onClick={handleSendOtp}
                disabled={loading || resendSeconds > 0}
                style={{
                  width: "100%",
                  padding: "10px",
                  marginBottom: "12px",
                  border: "1px solid #A8DDD2",
                  borderRadius: "10px",
                  background:
                    loading || resendSeconds > 0 ? "#EDF7F6" : "#FFFFFF",
                  color:
                    loading || resendSeconds > 0 ? "#91AAA7" : "#075E63",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor:
                    loading || resendSeconds > 0
                      ? "not-allowed"
                      : "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                {loading ? "Sending OTP..." : "Resend OTP"}
              </button>

              <div className="auth-field">
                <label>New Password</label>

                <input
                  type="password"
                  minLength={8}
                  maxLength={128}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  required
                />
              </div>

              <div className="auth-field">
                <label>Confirm New Password</label>

                <input
                  type="password"
                  minLength={8}
                  maxLength={128}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Confirm new password"
                  required
                />
              </div>

              {error && <p className="auth-error">{error}</p>}

              {message && (
                <p style={{ color: "#087F62", fontSize: "13px" }}>
                  {message}
                </p>
              )}

              <button
                type="submit"
                className="auth-submit"
                disabled={loading}
              >
                {loading ? "Resetting Password..." : "Reset Password"}
              </button>
            </form>
          )}

          <p className="auth-footer">
            Remember your password?{" "}
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setOtpSent(false);
                setShowSpamReminder(false);
                setResendSeconds(0);
                setError("");
                setMessage("");
              }}
            >
              Back to Login
            </button>
          </p>
        </div>
      </div>
    );
  }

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
          <h2>
            {isLogin
              ? "Welcome Back!"
              : signupType === "Company"
              ? "Register Your Company"
              : "Create Your Account"}
          </h2>

          <p>
            {isLogin
              ? "Sign in to access your PEOPRISM workspace."
              : signupType === "Company"
              ? "Create your company's PEOPRISM workspace."
              : "Start your journey with PEOPRISM."}
          </p>
        </div>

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
                  <option value="Company">Register a Company</option>
                  <option value="Admin">Legacy Admin Setup</option>
                </select>
              </div>

              {signupType === "Company" && (
                <>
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
                    Register your organization. The first account will become
                    its Company Owner and Admin.
                  </div>

                  <div className="auth-field">
                    <label>Company Name</label>

                    <input
                      type="text"
                      placeholder="Enter your registered company name"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="auth-field">
                    <label>Company Official Email</label>

                    <input
                      type="email"
                      placeholder="Enter company email"
                      value={companyEmail}
                      onChange={(e) => setCompanyEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="auth-field">
                    <label>Company Phone</label>

                    <input
                      type="tel"
                      placeholder="Enter company phone number"
                      value={companyPhone}
                      onChange={(e) => setCompanyPhone(e.target.value)}
                      required
                    />
                  </div>

                  <div className="auth-field">
                    <label>Company Address</label>

                    <input
                      type="text"
                      placeholder="Enter company address"
                      value={companyAddress}
                      onChange={(e) => setCompanyAddress(e.target.value)}
                      required
                    />
                  </div>

                  <h3
                    style={{
                      color: "#075E63",
                      fontSize: "15px",
                      margin: "8px 0 0",
                    }}
                  >
                    Company Owner Details
                  </h3>
                </>
              )}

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
                  {checkingAdmin
                    ? "Checking Admin setup..."
                    : adminSetupAvailable
                    ? "First Admin setup is available. Create the initial Admin account using your authorized setup key."
                    : "Admin setup already completed. Additional Admin accounts must be managed by an existing Company Admin."}
                </div>
              )}

              <div className="auth-field">
                <label>
                  {signupType === "Company"
                    ? "Company Owner Full Name"
                    : "Full Name"}
                </label>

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

          <div className="auth-field">
            <label>
              {signupType === "Company" && !isLogin
                ? "Owner Login Email"
                : "Email Address"}
            </label>

            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label>Password</label>

            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={
                !isLogin &&
                (signupType === "Admin" || signupType === "Company")
                  ? 8
                  : 6
              }
              required
            />
          </div>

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
            <p style={{ color: "#087F62", fontSize: "13px", margin: 0 }}>
              {message}
            </p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={
              loading ||
              checkingAdmin ||
              (!isLogin && signupType === "Admin" && !adminSetupAvailable)
            }
          >
            {loading
              ? "Please wait..."
              : isLogin
              ? "Login"
              : signupType === "Company"
              ? "Register Company"
              : signupType === "Admin"
              ? "Create Admin Account"
              : "Create Employee Account"}
          </button>

          {isLogin && (
            <button
              type="button"
              onClick={() => {
                setForgotMode(true);
                setResetEmail(email);
                setError("");
                setMessage("");
              }}
              style={{
                width: "100%",
                padding: "10px",
                marginTop: "5px",
                border: "none",
                background: "transparent",
                color: "#075E63",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Forgot Password?
            </button>
          )}
        </form>

        <div className="auth-divider">
          <span>OR</span>
        </div>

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
          {isLogin ? "Don't have an account? " : "Already have an account? "}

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