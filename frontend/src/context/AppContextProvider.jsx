import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { AppContext } from "./AppContext";
import { apiError, backendUrl } from "./api";


const AppContextProvider = ({ children }) => {
  const currencySymbol = "₹";

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [token, setTokenState] = useState(() => localStorage.getItem("token") || "");
  const [userData, setUserData] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const setToken = useCallback((value) => {
    if (value) localStorage.setItem("token", value);
    else localStorage.removeItem("token");
    setTokenState(value || "");
  }, []);

  const logout = useCallback(() => {
    setToken("");
    setUserData(null);
    setMessages([]);
  }, [setToken]);

  // ─── Doctors ────────────────────────────────────────────────────────────────
  const getDoctorsData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setDoctorsLoading(true);
    try {
      const { data } = await axios.get(`${backendUrl}/api/doctor/list`);
      if (data.success) setDoctors(data.doctors);
    } catch (error) {
      if (!silent) toast.error(apiError(error, "Could not load doctors. Please try again."));
    } finally {
      if (!silent) setDoctorsLoading(false);
    }
  }, []);

  // ─── Patient profile ───────────────────────────────────────────────────────
  const loadUserProfileData = useCallback(async () => {
    const activeToken = localStorage.getItem("token");
    if (!activeToken) return;
    setProfileLoading(true);
    try {
      const { data } = await axios.get(`${backendUrl}/api/user/get-profile`, {
        headers: { token: activeToken },
      });
      if (data.success) setUserData(data.userData);
    } catch (error) {
      if (error?.response?.status === 401) {
        logout();
        toast.error("Your session has expired. Please sign in again.");
      } else {
        toast.error(apiError(error, "Could not load your profile."));
      }
    } finally {
      setProfileLoading(false);
    }
  }, [logout]);

  // ─── Messages ──────────────────────────────────────────────────────────────
  /** Returns true only when the API confirmed the message was stored. */
  const sendMessage = useCallback(
    async (payload) => {
      try {
        const config = token ? { headers: { token } } : undefined;
        const { data } = await axios.post(`${backendUrl}/api/contact/send`, payload, config);
        if (data.success) {
          toast.success("Message sent successfully");
          return true;
        }
        toast.error(data.message || "Could not send your message.");
        return false;
      } catch (error) {
        toast.error(apiError(error, "Could not send your message."));
        return false;
      }
    },
    [token]
  );

  const getUserMessages = useCallback(
    async (userId) => {
      if (!userId || !token) return;
      setMessagesLoading(true);
      try {
        const { data } = await axios.get(`${backendUrl}/api/contact/user/${userId}`, {
          headers: { token },
        });
        if (data.success) setMessages(data.messages);
      } catch (error) {
        toast.error(apiError(error, "Could not load your messages."));
      } finally {
        setMessagesLoading(false);
      }
    },
    [token]
  );

  // ─── Effects ───────────────────────────────────────────────────────────────
  useEffect(() => {
    getDoctorsData();
  }, [getDoctorsData]);

  useEffect(() => {
    if (token) loadUserProfileData();
    else setUserData(null);
  }, [token, loadUserProfileData]);

  const value = useMemo(
    () => ({
      doctors,
      doctorsLoading,
      getDoctorsData,
      currencySymbol,
      backendUrl,
      token,
      setToken,
      userData,
      setUserData,
      profileLoading,
      loadUserProfileData,
      messages,
      messagesLoading,
      sendMessage,
      getUserMessages,
      logout,
    }),
    [
      doctors,
      doctorsLoading,
      getDoctorsData,
      token,
      setToken,
      userData,
      profileLoading,
      loadUserProfileData,
      messages,
      messagesLoading,
      sendMessage,
      getUserMessages,
      logout,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export default AppContextProvider;
