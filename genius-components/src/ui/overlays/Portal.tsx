import type { ReactElement, ReactNode } from 'react';
import { createPortal } from 'react-dom';

export const Portal = ({ children }: { children: ReactNode }): ReactElement =>
  createPortal(children, document.body);
