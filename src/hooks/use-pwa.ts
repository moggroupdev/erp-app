"use client";

import { useContext } from "react";
import PwaContext from "@/contexts/pwa/context";

export default function usePwa() {
  return useContext(PwaContext);
}
