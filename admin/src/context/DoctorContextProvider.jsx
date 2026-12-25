import { useCallback, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { DoctorContext } from "./DoctorContext";
import { apiError, backendUrl } from "./api";

const DoctorContextProvider = ({ children }) => {
  const [dToken, setDTokenState] = useState(() => localStorage.getItem("dToken") || "");
  const [appointments, setAppointments] = useState([]);
  const [dashData, setDashData] = useState(null);
  const [profileData, setProfileData] = useState(null);

  const setDToken = useCallback((value) => {
    if (value) localStorage.setItem("dToken", value);
    else localStorage.removeItem("dToken");
    setDTokenState(value || "");
  }, []);

  const logout = useCallback(() => {
    setDToken("");
    setAppointments([]);
    setDashData(null);
    setProfileData(null);
  }, [setDToken]);

  const handleAuthError = useCallback(
    (error, fallback) => {
      if (error?.response?.status === 401) {
        logout();
        toast.error("Your session has expired. Please sign in again.");
        return;
      }
      toast.error(apiError(error, fallback));
    },
    [logout]
  );

  const getAppointments = useCallback(async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/doctor/appointments`, {
        headers: { dtoken: dToken },
      });
      if (data.success) setAppointments([...(data.appointments || [])].reverse());
      else toast.error(data.message || "Could not load appointments.");
    } catch (error) {
      handleAuthError(error, "Could not load appointments.");
    }
  }, [dToken, handleAuthError]);

  const getDashData = useCallback(async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/doctor/dashboard`, {
        headers: { dtoken: dToken },
      });
      if (data.success) setDashData(data.dashData);
      else toast.error(data.message || "Could not load dashboard data.");
    } catch (error) {
      handleAuthError(error, "Could not load dashboard data.");
    }
  }, [dToken, handleAuthError]);

  const getProfileData = useCallback(async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/doctor/profile`, {
        headers: { dtoken: dToken },
      });
      if (data.success) setProfileData(data.profileData);
      else toast.error(data.message || "Could not load your profile.");
    } catch (error) {
      handleAuthError(error, "Could not load your profile.");
    }
  }, [dToken, handleAuthError]);

  const cancelAppointment = useCallback(
    async (appointmentId) => {
      try {
        const { data } = await axios.post(
          `${backendUrl}/api/doctor/cancel-appointment`,
          { appointmentId },
          { headers: { dtoken: dToken } }
        );
        if (data.success) {
          toast.success(data.message || "Appointment cancelled");
          getAppointments();
          getDashData();
        } else {
          toast.error(data.message || "Could not cancel the appointment.");
        }
      } catch (error) {
        handleAuthError(error, "Could not cancel the appointment.");
      }
    },
    [dToken, getAppointments, getDashData, handleAuthError]
  );

  const completeAppointment = useCallback(
    async (appointmentId) => {
      try {
        const { data } = await axios.post(
          `${backendUrl}/api/doctor/complete-appointment`,
          { appointmentId },
          { headers: { dtoken: dToken } }
        );
        if (data.success) {
          toast.success(data.message || "Appointment completed");
          getAppointments();
          getDashData();
        } else {
          toast.error(data.message || "Could not complete the appointment.");
        }
      } catch (error) {
        handleAuthError(error, "Could not complete the appointment.");
      }
    },
    [dToken, getAppointments, getDashData, handleAuthError]
  );

  const value = useMemo(
    () => ({
      dToken,
      setDToken,
      backendUrl,
      appointments,
      setAppointments,
      dashData,
      getDashData,
      profileData,
      setProfileData,
      getProfileData,
      getAppointments,
      cancelAppointment,
      completeAppointment,
      logout,
    }),
    [
      dToken,
      setDToken,
      appointments,
      dashData,
      getDashData,
      profileData,
      getProfileData,
      getAppointments,
      cancelAppointment,
      completeAppointment,
      logout,
    ]
  );

  return <DoctorContext.Provider value={value}>{children}</DoctorContext.Provider>;
};

export default DoctorContextProvider;
