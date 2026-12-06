'use client';

import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useMessages } from '@/lib/use-messages';

interface ConsentDialogProps {
  readonly open: boolean;
  readonly onAccept: () => void;
  readonly onReject: () => void;
}

export function ConsentDialog({ open, onAccept, onReject }: ConsentDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reduceMotion = useReducedMotion();
  const { messages } = useMessages();
  const copy = messages.consent;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      aria-labelledby="consent-title"
      className="consent-dialog"
      onCancel={(event) => {
        event.preventDefault();
        onReject();
      }}
      ref={dialogRef}
    >
      <motion.div initial={{ opacity: reduceMotion ? 1 : 0, y: reduceMotion ? 0 : 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}>
      <div className="dialog-kicker">{copy.kicker}</div>
      <h2 id="consent-title">{copy.title}</h2>
      <div className="consent-copy">
        <p>{copy.purpose}</p><p>{copy.ai}</p><p>{copy.retention}</p><p className="consent-note">{copy.disclaimer}</p>
      </div>
      <div className="dialog-actions">
        <button className="button button-quiet" onClick={onReject} type="button">
          {copy.reject}
        </button>
        <button className="button button-primary" onClick={onAccept} type="button">
          {copy.accept}
        </button>
      </div>
      </motion.div>
    </dialog>
  );
}
