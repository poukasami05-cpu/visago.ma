'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ACCEPTED_EXTENSIONS,
  DOCUMENT_SLOT_LIST,
  type DocumentSlot,
  type DocumentSlotDefinition,
} from '@visago/shared-types';
import { uploadRequestSchema } from '@visago/validation';

export type DocumentFiles = Record<DocumentSlot, File[]>;

interface DocumentUploadProps {
  readonly files: DocumentFiles;
  readonly errors: Partial<Record<DocumentSlot, string>>;
  readonly onChange: (slot: DocumentSlot, files: File[]) => void;
  readonly onError: (slot: DocumentSlot, message: string) => void;
}

function acceptFiles(
  definition: DocumentSlotDefinition,
  selected: File[],
  incoming: File[],
  onChange: DocumentUploadProps['onChange'],
  onError: DocumentUploadProps['onError'],
): void {
  if (incoming.length === 0) return;
  const nextFiles = definition.multiple ? [...selected, ...incoming] : incoming.slice(0, 1);
  const result = uploadRequestSchema.safeParse({
    slot: definition.slot,
    files: nextFiles.map((file) => ({
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    })),
  });
  if (!result.success) {
    onError(definition.slot, result.error.issues[0]?.message ?? 'Fichier invalide.');
    return;
  }
  onError(definition.slot, '');
  onChange(definition.slot, nextFiles);
}

function FilePreview({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  return (
    <li className="upload-file">
      {previewUrl ? (
        <img alt="" className="file-thumbnail" src={previewUrl} />
      ) : (
        <span aria-hidden="true" className="file-thumbnail file-document">
          PDF
        </span>
      )}
      <span className="file-name">
        <strong>{file.name}</strong>
        <small>{(file.size / 1024 / 1024).toFixed(2)} Mo</small>
      </span>
      <button
        aria-label={`Retirer ${file.name}`}
        className="file-remove"
        onClick={onRemove}
        type="button"
      >
        Retirer
      </button>
    </li>
  );
}

export function DocumentUpload({ files, errors, onChange, onError }: DocumentUploadProps) {
  const [dragSlot, setDragSlot] = useState<DocumentSlot | null>(null);
  const reduceMotion = useReducedMotion();

  return (
    <div className="upload-list">
      {DOCUMENT_SLOT_LIST.map((definition) => {
        const selected = files[definition.slot];
        const inputId = `upload-${definition.slot}`;

        return (
          <section className="upload-card" key={definition.slot}>
            <div className="upload-heading">
              <div>
                <label htmlFor={inputId}>{definition.label}</label>
                <p>{definition.description}</p>
              </div>
              <span className={definition.required ? 'required-tag' : 'optional-tag'}>
                {definition.required ? 'Requis' : 'Optionnel'}
              </span>
            </div>
            <motion.label
              animate={dragSlot === definition.slot ? { backgroundColor: 'rgba(245, 237, 223, 1)', scale: reduceMotion ? 1 : 1.01 } : { backgroundColor: 'rgba(250, 248, 244, 1)', scale: 1 }}
              className={dragSlot === definition.slot ? 'dropzone is-dragging' : 'dropzone'}
              htmlFor={inputId}
              onDragEnter={(event) => {
                event.preventDefault();
                setDragSlot(definition.slot);
              }}
              onDragLeave={() => setDragSlot(null)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                setDragSlot(null);
                acceptFiles(
                  definition,
                  selected,
                  Array.from(event.dataTransfer.files),
                  onChange,
                  onError,
                );
              }}
              transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
            >
              <span aria-hidden="true" className="dropzone-icon">
                ↑
              </span>
              <span>
                <strong>Choisir un fichier</strong> ou glisser-déposer
              </span>
              <small>
                PDF, JPG ou PNG · 5 Mo max · {selected.length}/{definition.maxFiles}
              </small>
              <input
                accept={ACCEPTED_EXTENSIONS.join(',')}
                id={inputId}
                multiple={definition.multiple}
                onChange={(event) => {
                  const incoming = Array.from(event.currentTarget.files ?? []);
                  event.currentTarget.value = '';
                  acceptFiles(definition, selected, incoming, onChange, onError);
                }}
                type="file"
              />
            </motion.label>
            {errors[definition.slot] && (
              <p className="field-error" role="alert">
                {errors[definition.slot]}
              </p>
            )}
            {selected.length > 0 && (
              <ul className="upload-files">
                {selected.map((file, index) => (
                  <FilePreview
                    file={file}
                    key={`${file.name}-${file.lastModified}-${index}`}
                    onRemove={() =>
                      onChange(
                        definition.slot,
                        selected.filter((_, fileIndex) => fileIndex !== index),
                      )
                    }
                  />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
