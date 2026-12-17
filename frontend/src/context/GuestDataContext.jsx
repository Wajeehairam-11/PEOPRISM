import { createContext, useContext, useState } from "react";

import {
  guestEmployees,
  guestDepartments,
  guestAttendance,
  guestLeaves,
  guestPerformance,
  guestDashboard,
  guestActivities,
  guestWeeklyAttendance,
} from "../data/guestData";

const GuestDataContext = createContext(null);

const getInitialData = () => ({
  employees: structuredClone(guestEmployees),
  departments: structuredClone(guestDepartments),
  attendance: structuredClone(guestAttendance),
  leaves: structuredClone(guestLeaves),
  performance: structuredClone(guestPerformance),
  activities: structuredClone(guestActivities),
  weeklyAttendance: structuredClone(guestWeeklyAttendance),
});

export function GuestDataProvider({ children }) {
  const [data, setData] = useState(getInitialData);

  const setEmployees = (value) => {
    setData((prev) => ({
      ...prev,
      employees:
        typeof value === "function" ? value(prev.employees) : value,
    }));
  };

  const setDepartments = (value) => {
    setData((prev) => ({
      ...prev,
      departments:
        typeof value === "function" ? value(prev.departments) : value,
    }));
  };

  const setAttendance = (value) => {
    setData((prev) => ({
      ...prev,
      attendance:
        typeof value === "function" ? value(prev.attendance) : value,
    }));
  };

  const setLeaves = (value) => {
    setData((prev) => ({
      ...prev,
      leaves:
        typeof value === "function" ? value(prev.leaves) : value,
    }));
  };

  const setPerformance = (value) => {
    setData((prev) => ({
      ...prev,
      performance:
        typeof value === "function" ? value(prev.performance) : value,
    }));
  };

  const setActivities = (value) => {
    setData((prev) => ({
      ...prev,
      activities:
        typeof value === "function" ? value(prev.activities) : value,
    }));
  };

  const resetGuestData = () => {
    setData(getInitialData());
  };

  const value = {
    employees: data.employees,
    setEmployees,

    departments: data.departments,
    setDepartments,

    attendance: data.attendance,
    setAttendance,

    leaves: data.leaves,
    setLeaves,

    performance: data.performance,
    setPerformance,

    activities: data.activities,
    setActivities,

    weeklyAttendance: data.weeklyAttendance,

    dashboard: guestDashboard,

    resetGuestData,
  };

  return (
    <GuestDataContext.Provider value={value}>
      {children}
    </GuestDataContext.Provider>
  );
}

export function useGuestData() {
  const context = useContext(GuestDataContext);

  if (!context) {
    throw new Error(
      "useGuestData must be used inside GuestDataProvider"
    );
  }

  return context;
}
