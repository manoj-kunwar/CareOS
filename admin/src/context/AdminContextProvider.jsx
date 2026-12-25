import { useCallback, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AdminContext } from "./AdminContext";
import { apiError, backendUrl } from "./api";

const AdminContextProvider = ({ children }) => {
  const [aToken, setATokenState] = useState(() => localStorage.getItem("aToken") || "");
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [dashData, setDashData] = useState(null);

  const setAToken = useCallback((value) => {
    if (value) localStorage.setItem("aToken", value);
    else localStorage.removeItem("aToken");
    setATokenState(value || "");
  }, []);

  const logout = useCallback(() => {
    setAToken("");
    setDoctors([]);
    setAppointments([]);
    setDashData(null);
  }, [setAToken]);

  const handleAuthError = useCallback(
    (error, fallback) => {
      if (error?.response?.status === 401) {
        logout();
        toast.error("Your admin session has expired. Please sign in again.");
        return;
      }
      toast.error(apiError(error, fallback));
    },
    [logout]
  );

  // ─── Doctors ────────────────────────────────────────────────────────────────
  const getAllDoctors = useCallback(async () => {
    try {
      const { data } = await axios.post(
        `${backendUrl}/api/admin/all-doctors`,
        {},
        { headers: { atoken: aToken } }
      );
      if (data.success) setDoctors(data.doctors);
      else toast.error(data.message || "Could not load doctors.");
    } catch (error) {
      handleAuthError(error, "Could not load doctors.");
    }
  }, [aToken, handleAuthError]);

  const changeAvailability = useCallback(
    async (docId) => {
      try {
        const { data } = await axios.post(
          `${backendUrl}/api/admin/change-availability`,
          { docId },
          { headers: { atoken: aToken } }
        );
        if (data.success) {
          toast.success(data.message || "Availability changed");
          getAllDoctors();
        } else {
          toast.error(data.message || "Could not change availability.");
        }
      } catch (error) {
        handleAuthError(error, "Could not change availability.");
      }
    },
    [aToken, getAllDoctors, handleAuthError]
  );

  // ─── Appointments ───────────────────────────────────────────────────────────
  const getAllAppointments = useCallback(async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/admin/appointments`, {
        headers: { atoken: aToken },
      });
      if (data.success) setAppointments(data.appointments);
      else toast.error(data.message || "Could not load appointments.");
    } catch (error) {
      handleAuthError(error, "Could not load appointments.");
    }
  }, [aToken, handleAuthError]);

  const getDashData = useCallback(async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/admin/dashboard`, {
        headers: { atoken: aToken },
      });
      if (data.success) setDashData(data.dashData);
      else toast.error(data.message || "Could not load dashboard data.");
    } catch (error) {
      handleAuthError(error, "Could not load dashboard data.");
    }
  }, [aToken, handleAuthError]);

  /** Cancel (or restore, if already cancelled) an appointment. */
  const toggleAppointmentStatus = useCallback(
    async (appointmentId) => {
      try {
        const { data } = await axios.post(
          `${backendUrl}/api/admin/cancel-appointment`,
          { appointmentId },
          { headers: { atoken: aToken } }
        );
        if (data.success) {
          toast.success(data.message || "Appointment updated");
          getAllAppointments();
          getDashData();
        } else {
          toast.error(data.message || "Could not update the appointment.");
        }
      } catch (error) {
        handleAuthError(error, "Could not update the appointment.");
      }
    },
    [aToken, getAllAppointments, getDashData, handleAuthError]
  );

  const completeAppointment = useCallback(
    async (appointmentId) => {
      try {
        const { data } = await axios.post(
          `${backendUrl}/api/admin/complete-appointment`,
          { appointmentId },
          { headers: { atoken: aToken } }
        );
        if (data.success) {
          toast.success(data.message || "Appointment completed");
          getAllAppointments();
          getDashData();
        } else {
          toast.error(data.message || "Could not complete the appointment.");
        }
      } catch (error) {
        handleAuthError(error, "Could not complete the appointment.");
      }
    },
    [aToken, getAllAppointments, getDashData, handleAuthError]
  );

  const value = useMemo(
    () => ({
      aToken,
      setAToken,
      backendUrl,
      doctors,
      getAllDoctors,
      changeAvailability,
      appointments,
      setAppointments,
      getAllAppointments,
      toggleAppointmentStatus,
      completeAppointment,
      dashData,
      getDashData,
      logout,
    }),
    [
      aToken,
      setAToken,
      doctors,
      getAllDoctors,
      changeAvailability,
      appointments,
      getAllAppointments,
      toggleAppointmentStatus,
      completeAppointment,
      dashData,
      getDashData,
      logout,
    ]
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
};

export default AdminContextProvider;
