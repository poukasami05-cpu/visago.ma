'use client';

import { useState, type FormEvent } from 'react';
import type {
  AdminApplicationDetail,
  AdminNoteVisibility,
  AdminSession,
} from '@/lib/admin-types';
import { adminApiClient } from '@/lib/api-client';
import { useMessages } from '@/lib/use-messages';

interface NotesPanelProps {
  readonly detail: AdminApplicationDetail;
  readonly session: AdminSession;
  readonly onUpdated: (detail: AdminApplicationDetail) => void;
}

export function NotesPanel({ detail, session, onUpdated }: NotesPanelProps) {
  const { locale, messages } = useMessages();
  const copy = messages.admin.detail;
  const [body, setBody] = useState('');
  const [visibility, setVisibility] = useState<AdminNoteVisibility>('INTERNAL');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const dateFormatter = new Intl.DateTimeFormat(
    locale === 'ar' ? 'ar-MA' : locale === 'en' ? 'en-GB' : 'fr-MA',
    { dateStyle: 'medium', timeStyle: 'short' },
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim()) {
      setError(messages.errors.required);
      return;
    }
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const updated = await adminApiClient.addNote(
        detail.id,
        { body: body.trim(), visibility },
        session,
      );
      onUpdated(updated);
      setBody('');
      setSuccess(copy.noteAdded);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : messages.errors.generic);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="admin-notes-title" className="admin-card admin-notes">
      <h3 className="admin-section-title" id="admin-notes-title">
        {copy.notesTitle}
      </h3>
      <form className="admin-note-form" onSubmit={handleSubmit}>
        <div className="admin-field">
          <label htmlFor="admin-note-body">{copy.noteBody}</label>
          <textarea
            id="admin-note-body"
            onChange={(event) => setBody(event.target.value)}
            placeholder={copy.notePlaceholder}
            value={body}
          />
        </div>
        <div className="admin-note-form-footer">
          <div className="admin-field">
            <label htmlFor="admin-note-visibility">{copy.noteVisibility}</label>
            <select
              id="admin-note-visibility"
              onChange={(event) => setVisibility(event.target.value as AdminNoteVisibility)}
              value={visibility}
            >
              <option value="INTERNAL">{copy.internal}</option>
              <option value="CLIENT">{copy.clientVisible}</option>
            </select>
          </div>
          <button className="button button-primary" disabled={busy} type="submit">
            {busy ? copy.working : copy.saveNote}
          </button>
        </div>
      </form>

      {error && (
        <p className="admin-alert" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="admin-success" role="status">
          {success}
        </p>
      )}

      {detail.notes.length === 0 ? (
        <p className="admin-muted">{copy.noteEmpty}</p>
      ) : (
        <ol className="admin-timeline">
          {detail.notes.map((note) => (
            <li key={note.id}>
              <div className="admin-timeline-head">
                <span
                  className={`admin-tag${note.visibility === 'CLIENT' ? ' admin-tag-client' : ''}`}
                >
                  {note.visibility === 'CLIENT' ? copy.clientBadge : copy.internalBadge}
                </span>
                <bdi className="ltr-isolate admin-timeline-date" dir="ltr">
                  {dateFormatter.format(new Date(note.createdAt))}
                </bdi>
              </div>
              <p>{note.body}</p>
              <small>{note.authorName}</small>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
