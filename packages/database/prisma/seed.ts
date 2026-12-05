import {
  ApplicationStatus,
  ConsentType,
  DocumentSlot,
  DocumentStatus,
  NoteVisibility,
  OtpChannel,
  PrismaClient,
  UserRole,
} from '@prisma/client';

const prisma = new PrismaClient();

interface DemoApplicationSeed {
  readonly reference: string;
  readonly packId: 'standard' | 'premium' | 'gold';
  readonly status: ApplicationStatus;
  readonly firstName: string;
  readonly lastName: string;
  readonly advisorIndex: number;
  readonly withDocuments: boolean;
}

// Références volontairement fixes pour rendre le seed idempotent.
// Alphabet sans 0/O/1/I.
const DEMO_APPLICATIONS: readonly DemoApplicationSeed[] = [
  {
    reference: 'VSG-26-DMAA',
    packId: 'standard',
    status: ApplicationStatus.SUBMITTED,
    firstName: '[DÉMO] Ahmed',
    lastName: 'Candidat',
    advisorIndex: 0,
    withDocuments: false,
  },
  {
    reference: 'VSG-26-DMAB',
    packId: 'premium',
    status: ApplicationStatus.AI_REVIEWING,
    firstName: '[DÉMO] Salma',
    lastName: 'Candidat',
    advisorIndex: 0,
    withDocuments: true,
  },
  {
    reference: 'VSG-26-DMAC',
    packId: 'premium',
    status: ApplicationStatus.ADVISOR_REVIEW,
    firstName: '[DÉMO] Youssef',
    lastName: 'Candidat',
    advisorIndex: 1,
    withDocuments: true,
  },
  {
    reference: 'VSG-26-DMAD',
    packId: 'gold',
    status: ApplicationStatus.ACTION_REQUIRED,
    firstName: '[DÉMO] Imane',
    lastName: 'Candidat',
    advisorIndex: 1,
    withDocuments: true,
  },
  {
    reference: 'VSG-26-DMAE',
    packId: 'standard',
    status: ApplicationStatus.READY_FOR_DEPOSIT,
    firstName: '[DÉMO] Karim',
    lastName: 'Candidat',
    advisorIndex: 0,
    withDocuments: true,
  },
  {
    reference: 'VSG-26-DMAF',
    packId: 'gold',
    status: ApplicationStatus.COMPLETED,
    firstName: '[DÉMO] Nadia',
    lastName: 'Candidat',
    advisorIndex: 1,
    withDocuments: true,
  },
];

const DEMO_SLOTS: readonly DocumentSlot[] = [
  DocumentSlot.PHOTO,
  DocumentSlot.PASSPORT,
  DocumentSlot.CIN_RECTO,
  DocumentSlot.CIN_VERSO,
];

function demoFileFor(slot: DocumentSlot): { fileName: string; mimeType: string } {
  switch (slot) {
    case DocumentSlot.PHOTO:
      return { fileName: 'photo.jpg', mimeType: 'image/jpeg' };
    case DocumentSlot.PASSPORT:
      return { fileName: 'passeport.pdf', mimeType: 'application/pdf' };
    default:
      return { fileName: `${slot.toLowerCase()}.jpg`, mimeType: 'image/jpeg' };
  }
}

async function main(): Promise<void> {
  console.warn('Seed Visago — données de démonstration uniquement.');

  const admin = await prisma.user.upsert({
    where: { email: 'admin.demo@visago.test' },
    update: { role: UserRole.ADMIN, fullName: '[DÉMO] Administrateur' },
    create: {
      email: 'admin.demo@visago.test',
      fullName: '[DÉMO] Administrateur',
      role: UserRole.ADMIN,
      phone: '0600000000',
    },
  });

  const advisors = await Promise.all(
    [
      { email: 'advisor1.demo@visago.test', fullName: '[DÉMO] Conseiller 1' },
      { email: 'advisor2.demo@visago.test', fullName: '[DÉMO] Conseiller 2' },
    ].map((advisor, index) =>
      prisma.user.upsert({
        where: { email: advisor.email },
        update: { role: UserRole.ADVISOR, fullName: advisor.fullName },
        create: {
          email: advisor.email,
          fullName: advisor.fullName,
          role: UserRole.ADVISOR,
          phone: `060000000${index + 1}`,
        },
      }),
    ),
  );

  await prisma.application.deleteMany({
    where: { reference: { in: DEMO_APPLICATIONS.map((app) => app.reference) } },
  });

  for (const demo of DEMO_APPLICATIONS) {
    const advisor = advisors[demo.advisorIndex] ?? advisors[0];
    const completedAt = demo.status === ApplicationStatus.COMPLETED ? new Date() : null;

    await prisma.application.create({
      data: {
        reference: demo.reference,
        packId: demo.packId,
        status: demo.status,
        locale: 'fr',
        firstName: demo.firstName,
        lastName: demo.lastName,
        email: `${demo.reference.toLowerCase()}@demo.visago.test`,
        phone: '0612345678',
        city: 'Casablanca',
        nationality: 'MA',
        advisorId: advisor?.id ?? null,
        completedAt,
        consents: {
          create: {
            type: ConsentType.LAW_09_08,
            textVersion: 'demo-2026-01',
            textHash: 'demo-consent-hash-not-a-real-user',
            accepted: true,
            ipHash: 'demo-ip-hash',
            userAgent: 'seed-script',
          },
        },
        statusEvents: {
          create: [
            {
              fromStatus: null,
              toStatus: ApplicationStatus.SUBMITTED,
              automatic: true,
              reason: 'Création de la demande (démo)',
            },
            ...(demo.status === ApplicationStatus.SUBMITTED
              ? []
              : [
                  {
                    fromStatus: ApplicationStatus.SUBMITTED,
                    toStatus: demo.status,
                    automatic: demo.status === ApplicationStatus.AI_REVIEWING,
                    actorId: advisor?.id ?? null,
                    actorRole: UserRole.ADVISOR,
                    reason: 'Transition de démonstration',
                  },
                ]),
          ],
        },
        notes:
          demo.status === ApplicationStatus.ADVISOR_REVIEW
            ? {
                create: {
                  authorId: admin.id,
                  body: 'Note interne de démonstration — ne pas contacter le candidat avant le contrôle final.',
                  visibility: NoteVisibility.INTERNAL,
                },
              }
            : undefined,
        documents: demo.withDocuments
          ? {
              create: DEMO_SLOTS.map((slot) => {
                const file = demoFileFor(slot);
                return {
                  slot,
                  status:
                    demo.status === ApplicationStatus.COMPLETED
                      ? DocumentStatus.ACCEPTED
                      : DocumentStatus.UPLOADED,
                  storagePath: `applications/${demo.reference}/${slot.toLowerCase()}/demo-${slot.toLowerCase()}`,
                  fileName: file.fileName,
                  mimeType: file.mimeType,
                  sizeBytes: 128 * 1024,
                  uploadedAt: new Date(),
                };
              }),
            }
          : undefined,
      },
    });
  }

  // Un challenge OTP de démonstration (code non utilisable en clair : hash factice).
  await prisma.otpChallenge.deleteMany({
    where: { reference: 'VSG-26-DMAC', contactHash: 'demo-contact-hash' },
  });
  await prisma.otpChallenge.create({
    data: {
      reference: 'VSG-26-DMAC',
      contactHash: 'demo-contact-hash',
      codeHash: 'demo-code-hash',
      channel: OtpChannel.EMAIL,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    },
  });

  console.warn(
    `Seed terminé : 1 admin, ${advisors.length} conseillers, ${DEMO_APPLICATIONS.length} dossiers démo.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error('Échec du seed :', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
