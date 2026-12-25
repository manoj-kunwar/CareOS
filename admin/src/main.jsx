import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.jsx";
import AdminContextProvider from "./context/AdminContextProvider.jsx";
import DoctorContextProvider from "./context/DoctorContextProvider.jsx";
import AppContextProvider from "./context/AppContextProvider.jsx";
import ThemeProvider from "./context/ThemeContext.jsx";
import { initTheme } from "./utils/theme.js";

// Apply the saved theme before the first paint. index.html has no inline
// bootstrap script on purpose so the Vercel CSP can stay strict.
initTheme();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AdminContextProvider>
          <DoctorContextProvider>
            <AppContextProvider>
              <App />
            </AppContextProvider>
          </DoctorContextProvider>
        </AdminContextProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
);
