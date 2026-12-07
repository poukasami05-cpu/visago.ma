import { forbidden, notFound } from '../errors/app-error';
import type { ApplicationRepository } from '../repositories/ports';
import type { ApplicationRecord, UserRecord } from '../repositories/types';

/** Vérifie l'existence du dossier et la portée conseiller (accès limité aux dossiers assignés). */
export async function loadScopedApplication(
  applications: ApplicationRepository,
  user: UserRecord,
  applicationId: string,
): Promise<ApplicationRecord> {
  const application = await applications.findById(applicationId);
  if (!application) throw notFound('Dossier introuvable.');
  if (user.role === 'ADVISOR' && application.advisorId !== user.id) {
    throw forbidden('Ce dossier ne vous est pas assigné.');
  }
  return application;
}
