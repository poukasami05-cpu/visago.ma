import type {
  ApplicationRecord,
  DocumentRecord,
  NoteRecord,
  StatusEventRecord,
} from '../repositories/types';

export function applicationView(application: ApplicationRecord) {
  return {
    id: application.id,
    reference: application.reference,
    packId: application.packId,
    status: application.status,
    locale: application.locale,
    applicant: {
      firstName: application.firstName,
      lastName: application.lastName,
      email: application.email,
      phone: application.phone,
      birthDate: application.birthDate?.toISOString().slice(0, 10) ?? null,
      nationality: application.nationality,
      city: application.city,
      address: application.address,
      plannedReturnDate: application.plannedReturnDate?.toISOString().slice(0, 10) ?? null,
    },
    advisorId: application.advisorId,
    completedAt: application.completedAt?.toISOString() ?? null,
    closedAt: application.closedAt?.toISOString() ?? null,
    createdAt: application.createdAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
  };
}

export function documentView(document: DocumentRecord) {
  return {
    id: document.id,
    slot: document.slot,
    status: document.status,
    fileName: document.fileName,
    mimeType: document.mimeType,
    sizeBytes: document.sizeBytes,
    aiVerdict: document.aiVerdict,
    uploadedAt: document.uploadedAt?.toISOString() ?? null,
  };
}

export function timelineView(event: StatusEventRecord) {
  return {
    id: event.id,
    fromStatus: event.fromStatus,
    toStatus: event.toStatus,
    reason: event.reason,
    automatic: event.automatic,
    actorRole: event.actorRole,
    createdAt: event.createdAt.toISOString(),
  };
}

export function noteView(note: NoteRecord) {
  return {
    id: note.id,
    body: note.body,
    visibility: note.visibility,
    authorId: note.authorId,
    createdAt: note.createdAt.toISOString(),
  };
}
