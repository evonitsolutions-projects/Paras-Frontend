import { createContext } from 'react';

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

export const ConfirmContext = createContext<((o: ConfirmOptions) => Promise<boolean>) | null>(null);
