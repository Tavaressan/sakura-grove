"use client";

import { createContext, useContext, type ReactNode } from "react";
import { TEXTS, type Locale } from "./texts";

const LocaleContext = createContext<Locale>("en");

/** Tells the client components of a page its language. */
export function LocaleProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export const useLocale = () => useContext(LocaleContext);

/** The texts of the interface in the language of the page. */
export const useTexts = () => TEXTS[useLocale()];
