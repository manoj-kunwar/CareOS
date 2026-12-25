import { useMemo } from "react";
import { AppContext } from "./AppContext";
import { calculateAge, slotDateFormat } from "./format";

const AppContextProvider = ({ children }) => {
  const value = useMemo(
    () => ({
      currency: "₹",
      calculateAge,
      slotDateFormat,
      slotDateFormate: slotDateFormat,
    }),
    []
  );
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export default AppContextProvider;
