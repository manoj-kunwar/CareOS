import { Suspense, lazy, useContext } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import { AdminContext } from "./context/AdminContext";
import { DoctorContext } from "./context/DoctorContext";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";

const Login = lazy(() => import("./pages/Login"));
const Dashboard = lazy(() => import("./pages/Admin/Dashboard"));
const AllApointments = lazy(() => import("./pages/Admin/AllApointments"));
const DoctorsList = lazy(() => import("./pages/Admin/DoctorsList"));
const AddDoctor = lazy(() => import("./pages/Admin/AddDoctor"));
const Messages = lazy(() => import("./pages/Admin/Messages"));
const Reviews = lazy(() => import("./pages/Admin/Reviews"));
const DoctorDashboard = lazy(() => import("./pages/Doctor/DoctorDashboard"));
const DoctorAppointments = lazy(() => import("./pages/Doctor/DoctorAppointments"));
const DoctorProfile = lazy(() => import("./pages/Doctor/DoctorProfile"));

const Fallback = () => (
  <div role="status" aria-live="polite" className="flex min-h-[50vh] items-center justify-center">
    <span className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    <span className="sr-only">Loading…</span>
  </div>
);

const Shell = ({ children }) => (
  <div className="min-h-screen bg-surface">
    <Navbar />
    <div className="flex items-start">
      <Sidebar />
      <main className="min-w-0 flex-1 p-4 sm:p-6">
        <Suspense fallback={<Fallback />}>{children}</Suspense>
      </main>
    </div>
  </div>
);

const App = () => {
  const { aToken } = useContext(AdminContext);
  const { dToken } = useContext(DoctorContext);

  return (
    <>
      <ToastContainer position="top-right" autoClose={3500} closeOnClick pauseOnHover />

      {aToken ? (
        <Shell>
          <Routes>
            <Route path="/" element={<Navigate to="/admin-dashboard" replace />} />
            <Route path="/admin-dashboard" element={<Dashboard />} />
            <Route path="/all-appointments" element={<AllApointments />} />
            <Route path="/add-doctor" element={<AddDoctor />} />
            <Route path="/doctor-list" element={<DoctorsList />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/reviews" element={<Reviews />} />
            <Route path="*" element={<Navigate to="/admin-dashboard" replace />} />
          </Routes>
        </Shell>
      ) : dToken ? (
        <Shell>
          <Routes>
            <Route path="/" element={<Navigate to="/doctor-dashboard" replace />} />
            <Route path="/doctor-dashboard" element={<DoctorDashboard />} />
            <Route path="/doctor-appointments" element={<DoctorAppointments />} />
            <Route path="/doctor-profile" element={<DoctorProfile />} />
            <Route path="*" element={<Navigate to="/doctor-dashboard" replace />} />
          </Routes>
        </Shell>
      ) : (
        <Suspense fallback={<Fallback />}>
          <Routes>
            <Route path="*" element={<Login />} />
          </Routes>
        </Suspense>
      )}
    </>
  );
};

export default App;
