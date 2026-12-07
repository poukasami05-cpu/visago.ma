import type { AdminApplicationListItem, PaginatedResponse } from '@visago/shared-types';
import { forbidden, unauthorized } from '../errors/app-error';
import { parseOptionalDate } from '../lib/dates';
import type {
  AiReportRepository,
  ApplicationRepository,
  AuditLogRepository,
  AuthRepository,
  DocumentRepository,
  NoteRepository,
  PaymentRepository,
  StatusEventRepository,
  UserRepository,
} from '../repositories/ports';
import type { UserRecord } from '../repositories/types';
import type { AdminListQuery } from '../schemas/admin.schema';
import { loadScopedApplication } from './admin-scope';
import { applicationView, documentView, noteView, timelineView } from './admin-view';

interface AdminServiceDeps {
  readonly applications: ApplicationRepository;
  readonly documents: DocumentRepository;
  readonly statusEvents: StatusEventRepository;
  readonly notes: NoteRepository;
  readonly payments: PaymentRepository;
  readonly users: UserRepository;
  readonly aiReports: AiReportRepository;
  readonly auditLogs: AuditLogRepository;
  readonly auth: AuthRepository;
}

/** Back-office : authentification, portée conseiller/admin et lecture des dossiers. */
export class AdminService {
  constructor(private readonly deps: AdminServiceDeps) {}

  async authenticate(token: string | undefined): Promise<UserRecord> {
    if (!token) throw unauthorized();
    const authUser = await this.deps.auth.getUserFromToken(token);
    if (!authUser) throw unauthorized('Session expirée ou invalide.');
    const user =
      (await this.deps.users.findByAuthId(authUser.authId)) ??
      (await this.deps.users.findByEmail(authUser.email));
    if (!user) throw forbidden('Compte back-office introuvable.');
    if (user.role !== 'ADVISOR' && user.role !== 'ADMIN') {
      throw forbidden('Accès réservé aux conseillers et administrateurs.');
    }
    return user;
  }

  async listApplications(
    user: UserRecord,
    query: AdminListQuery,
  ): Promise<PaginatedResponse<AdminApplicationListItem>> {
    const advisorId = user.role === 'ADVISOR' ? user.id : query.advisorId;
    const result = await this.deps.applications.list({
      status: query.status,
      packId: query.packId,
      advisorId,
      search: query.search,
      createdFrom: parseOptionalDate(query.from) ?? undefined,
      createdTo: parseOptionalDate(query.to) ?? undefined,
      cursor: query.cursor,
      limit: query.limit,
    });
    return {
      items: result.items.map((application) => ({
        id: application.id,
        reference: application.reference,
        packId: application.packId,
        status: application.status,
        applicantName: `${application.firstName} ${application.lastName}`,
        advisorId: application.advisorId,
        createdAt: application.createdAt.toISOString(),
        updatedAt: application.updatedAt.toISOString(),
      })),
      nextCursor: result.nextCursor,
    };
  }

  async getDetail(user: UserRecord, applicationId: string) {
    const application = await loadScopedApplication(this.deps.applications, user, applicationId);
    const [documents, timeline, notes, payments, report, auditLog] = await Promise.all([
      this.deps.documents.listByApplication(applicationId),
      this.deps.statusEvents.listByApplication(applicationId),
      this.deps.notes.listByApplication(applicationId),
      this.deps.payments.listByApplication(applicationId),
      this.deps.aiReports.findLatestByApplication(applicationId),
      this.deps.auditLogs.listByApplication(applicationId, 100),
    ]);
    return {
      ...applicationView(application),
      documents: documents.map(documentView),
      timeline: timeline.map(timelineView),
      notes: notes.map(noteView),
      payments,
      aiReport: report,
      auditLog,
    };
  }
}
