"use client";

import { useSyncExternalStore } from "react";
import { BASE_CURRENCY, isCurrencyCode, type CurrencyCode } from "@/lib/currency";

const STORAGE_KEY = "sellout:currency";
const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener("storage", onChange); // keeps other open tabs in sync
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function readStoredCurrency(): CurrencyCode {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return isCurrencyCode(stored) ? stored : BASE_CURRENCY;
}

/** The visitor's chosen display currency, remembered in localStorage. EUR during server render. */
export function useSelectedCurrency(): CurrencyCode {
  return useSyncExternalStore(subscribe, readStoredCurrency, () => BASE_CURRENCY);
}

export function setSelectedCurrency(currency: CurrencyCode): void {
  window.localStorage.setItem(STORAGE_KEY, currency);
  listeners.forEach((notify) => notify());
}
