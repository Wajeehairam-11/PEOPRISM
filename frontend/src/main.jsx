import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "./index.css";
import App from "./App.jsx";

import { AuthProvider } from "./context/AuthContext.jsx";
import { GuestDataProvider } from "./context/GuestDataContext.jsx";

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
