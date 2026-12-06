'use client';
import { DialogFrame, type DialogProps } from './dialog';
export function Drawer(props: DialogProps) {
  return <DialogFrame {...props} drawer />;
}
