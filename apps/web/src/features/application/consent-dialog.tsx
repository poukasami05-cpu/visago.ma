'use client';

import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface ConsentDialogProps {
  readonly open: boolean;
  readonly onAccept: () => void;
  readonly onReject: () => void;
}

export function ConsentDialog({ open, onAccept, onReject }: ConsentDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reduceMotion = useReducedMotion();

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
      <div className="dialog-kicker">Protection de vos données</div>
      <h2 id="consent-title">Votre accord avant de continuer</h2>
      <div className="consent-copy">
        <p>
          Vos informations d’identité, coordonnées, projet de voyage et documents servent uniquement
          à préparer et suivre votre dossier de demande de visa.
        </p>
        <p>
          Vos documents sont analysés par un service de pré-contrôle automatisé fourni par un
          prestataire d’IA soumis à des obligations de confidentialité. Cette analyse est indicative
          et un conseiller prend les décisions relatives à votre dossier.
        </p>
        <p>
          Les documents sont supprimés 90 jours après la décision finale. Vous pouvez demander
          l’accès, la rectification, l’opposition ou l’effacement de vos données en écrivant à
          l’adresse de contact indiquée dans les mentions légales.
        </p>
        <p className="consent-note">
          Visago.ma prépare votre dossier mais ne délivre pas de visa et ne peut pas garantir la
          décision des autorités consulaires.
        </p>
      </div>
      <div className="dialog-actions">
        <button className="button button-quiet" onClick={onReject} type="button">
          Refuser
        </button>
        <button className="button button-primary" onClick={onAccept} type="button">
          J’accepte et je continue
        </button>
      </div>
      </motion.div>
    </dialog>
  );
}
