import {
  generateReference,
  type ApplicationCreatedResponse,
} from '@visago/shared-types';
import type { CreateApplicationInput } from '@visago/validation';
import { AppError, notFound } from '../errors/app-error';
import { parseOptionalDate } from '../lib/dates';
import type { ApplicationRepository, StatusEventRepository } from '../repositories/ports';
import type { ServiceContext } from '../types/context';
import type { AuditService } from './audit.service';

interface ApplicationServiceDeps {
  readonly applications: ApplicationRepository;
  readonly statusEvents: StatusEventRepository;
  readonly audit: AuditService;
  readonly clock: () => Date;
}

const MAX_REFERENCE_ATTEMPTS = 8;

/** Création et lecture d'un dossier (référence unique + événement initial). */
export class ApplicationService {
  constructor(private readonly deps: ApplicationServiceDeps) {}

  async create(
    input: CreateApplicationInput,
    context: ServiceContext,
  ): Promise<ApplicationCreatedResponse> {
    const reference = await this.allocateReference();
    const now = this.deps.clock();
    const applicant = input.applicant;
    const created = await this.deps.applications.create({
      reference,
      packId: input.packId,
      locale: input.locale,
      firstName: applicant.firstName,
      lastName: applicant.lastName,
      email: applicant.email,
      phone: applicant.phone,
      birthDate: parseOptionalDate(applicant.birthDate),
      nationality: applicant.nationality ?? null,
      city: applicant.city ?? null,
      address: applicant.address ?? null,
      plannedReturnDate: parseOptionalDate(applicant.plannedReturnDate),
      status: 'SUBMITTED',
    });

    await this.deps.statusEvents.create({
      applicationId: created.id,
      fromStatus: null,
      toStatus: 'SUBMITTED',
      reason: 'Création de la demande',
      automatic: true,
      actorId: null,
      actorRole: null,
      createdAt: now,
    });
    await this.deps.audit.record({
      action: 'APPLICATION_CREATED',
      entityType: 'Application',
      entityId: created.id,
      applicationId: created.id,
      actorRole: 'CLIENT',
      metadata: { reference, packId: created.packId },
      context,
    });

    return { id: created.id, reference, packId: created.packId, status: created.status };
  }

  async getById(id: string) {
    const application = await this.deps.applications.findById(id);
    if (!application) throw notFound('Dossier introuvable.');
    return application;
  }

  private async allocateReference(): Promise<string> {
    for (let attempt = 0; attempt < MAX_REFERENCE_ATTEMPTS; attempt += 1) {
      const candidate = generateReference();
      const existing = await this.deps.applications.findByReference(candidate);
      if (!existing) return candidate;
    }
    throw new AppError(
      'REFERENCE_ALLOCATION_FAILED',
      500,
      'Impossible de générer une référence unique pour le moment.',
    );
  }
}
