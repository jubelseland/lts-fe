"use client";

import React, { createContext, useContext, useState } from "react";
import { SchoolConfig } from "@/lib/types";

interface SchoolContextType {
  school: SchoolConfig;
  setSchool: (school: SchoolConfig) => void;
}

const defaultSchool: SchoolConfig = {
  id: "lts-001",
  name: "Liga Top Skor",
  subdomain: "ligatopskor",
  logo: "/images/logo-lts-emblem.png",
  primaryColor: "#2B3990", // navy perisai logo
  accentColor: "#BE1E2D",  // merah tulisan logo
  tagline: "Ekosistem Digital Sepak Bola Terlengkap",
};

const SchoolContext = createContext<SchoolContextType>({
  school: defaultSchool,
  setSchool: () => {},
});

export const SchoolProvider = ({ children }: { children: React.ReactNode }) => {
  const [school, setSchool] = useState<SchoolConfig>(defaultSchool);

  return (
    <SchoolContext.Provider value={{ school, setSchool }}>
      {children}
    </SchoolContext.Provider>
  );
};

export const useSchool = () => useContext(SchoolContext);
