import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { TouchKeyboardKind } from './keyboardInput';

export interface TouchKeyboardFieldConfig {
  id: string;
  kind: TouchKeyboardKind;
  value: string;
  onValueChange: (next: string) => void;
  maxLength?: number;
  decimalSeparator?: string;
  showDecimal?: boolean;
  label?: string;
}

interface TouchKeyboardContextValue {
  activeField: TouchKeyboardFieldConfig | null;
  openField: (field: TouchKeyboardFieldConfig) => void;
  syncActiveValue: (id: string, value: string) => void;
  closeField: () => void;
  /** Закрывает панель, только если ещё активно именно это поле (safe unmount guard). */
  closeFieldIfActive: (id: string) => void;
}

const TouchKeyboardContext = createContext<TouchKeyboardContextValue | null>(null);

// Единственный держатель "какое поле сейчас редактируется" на всё Edge-приложение —
// TouchKeyboardPanel в App.tsx рендерит ровно один экземпляр клавиатуры для активного поля.
export const TouchKeyboardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeField, setActiveField] = useState<TouchKeyboardFieldConfig | null>(null);

  const openField = useCallback((field: TouchKeyboardFieldConfig) => {
    setActiveField(field);
  }, []);

  const closeField = useCallback(() => setActiveField(null), []);

  const closeFieldIfActive = useCallback((id: string) => {
    setActiveField((current) => (current && current.id === id ? null : current));
  }, []);

  const syncActiveValue = useCallback((id: string, value: string) => {
    setActiveField((current) => (current && current.id === id ? { ...current, value } : current));
  }, []);

  const value = useMemo<TouchKeyboardContextValue>(
    () => ({ activeField, openField, closeField, closeFieldIfActive, syncActiveValue }),
    [activeField, openField, closeField, closeFieldIfActive, syncActiveValue],
  );

  return <TouchKeyboardContext.Provider value={value}>{children}</TouchKeyboardContext.Provider>;
};

export function useTouchKeyboardContext(): TouchKeyboardContextValue {
  const ctx = useContext(TouchKeyboardContext);
  if (!ctx) {
    throw new Error('TouchKeyboardProvider is not mounted');
  }
  return ctx;
}
