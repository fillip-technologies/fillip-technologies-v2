"use client";

import { createContext, useContext } from "react";

/**
 * True inside the admin preview (/admin/ad-preview/<id>). Lead forms read it
 * and don't submit, so checking a page never creates a fake lead.
 */
const AdPreviewContext = createContext(false);

export function AdPreviewProvider({ children }: { children: React.ReactNode }) {
  return <AdPreviewContext.Provider value>{children}</AdPreviewContext.Provider>;
}

export function useAdPreview(): boolean {
  return useContext(AdPreviewContext);
}
