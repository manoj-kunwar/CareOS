import { lazy, Suspense, useContext } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ErrorBoundary from "./components/ErrorBoundary";
import ScrollToTop from "./components/ScrollToTop";
import { AppContext } from "./context/AppContext";

// Route-level code splitting keeps the first visit small; the video SDK only
// loads when a patient opens their appointments page.
const Home = lazy(() => import("./pages/Home"));
const Doctors = lazy(() => import("./pages/Doctors"));
const Login = lazy(() => import("./pages/Login"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const MyProfile = lazy(() => import("./pages/MyProfile"));
const MyAppointments = lazy(() => import("./pages/MyAppointments"));
const Appointment = lazy(() => import("./pages/Appointment"));
const Careers = lazy(() => import("./pages/Careers"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const Terms = lazy(() => import("./pages/Terms"));
const MyMessages = lazy(() => import("./pages/MyMessages"));
const NotFound = lazy(() => import("./pages/NotFound"));

const RouteFallback = () => (
  <div role="status" aria-live="polite" className="flex min-h-[60vh] items-center justify-center bg-canvas">
    <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-primary/25 border-t-primary" />
    <span className="sr-only">Loading page…</span>
  </div>
);

/** Redirects signed-out visitors to the login page, remembering where they were going. */
const ProtectedRoute = ({ children }) => {
  const { token } = useContext(AppContext);
  const location = useLocation();
  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
};

const App = () => {
  return (
    <>
      <ToastContainer position="top-right" autoClose={3500} closeOnClick pauseOnHover />
      <ScrollToTop />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-primary focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-on-primary focus:shadow-lift"
      >
        Skip to main content
      </a>

      <Navbar />

      <div id="main-content" className="flex min-h-screen flex-col pt-20">
        <ErrorBoundary>
          {/* Routes and Footer share one Suspense boundary so the footer never
              paints beside the loading spinner and then jumps down (CLS). */}
          <Suspense fallback={<RouteFallback />}>
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/doctors" element={<Doctors />} />
                <Route path="/doctors/:speciality" element={<Doctors />} />
                <Route path="/login" element={<Login />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/careers" element={<Careers />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/appointment/:docId" element={<Appointment />} />
                <Route
                  path="/my-profile"
                  element={
                    <ProtectedRoute>
                      <MyProfile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-appointments"
                  element={
                    <ProtectedRoute>
                      <MyAppointments />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-messages"
                  element={
                    <ProtectedRoute>
                      <MyMessages />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Footer />
          </Suspense>
        </ErrorBoundary>
      </div>
    </>
  );
};

export default App;
