import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "./index.css";
import App from "./App.jsx";

import { AuthProvider } from "./context/AuthContext.jsx";
import { GuestDataProvider } from "./context/GuestDataContext.jsx";

// Capture PWA install event before React mounts
window.deferredPEOPRISMInstallPrompt = null;

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();

  window.deferredPEOPRISMInstallPrompt = event;

  window.dispatchEvent(
    new Event("peoprism-install-ready")
  );
});

window.addEventListener("appinstalled", () => {
  window.deferredPEOPRISMInstallPrompt = null;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        console.log("PEOPRISM Service Worker active:", registration.scope);
      })
      .catch((error) => {
        console.error("Service Worker error:", error);
      });
  });
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <GuestDataProvider>
          <App />
        </GuestDataProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>
);