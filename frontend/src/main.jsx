import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "./index.css";
import App from "./App.jsx";

import { AuthProvider } from "./context/AuthContext.jsx";
import { GuestDataProvider } from "./context/GuestDataContext.jsx";

// PEOPRISM PWA Service Worker Registration
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        console.log("PEOPRISM Service Worker registered:", registration.scope);
      })
      .catch((error) => {
        console.error("PEOPRISM Service Worker registration failed:", error);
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