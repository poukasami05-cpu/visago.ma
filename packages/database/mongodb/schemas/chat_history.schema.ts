import type { MongoCollectionDefinition, MongoIndexSpecification } from '../types';

export const CHAT_HISTORY_COLLECTION = 'chat_history';

/** Rétention de l'historique de conversation : 1 an. */
export const CHAT_HISTORY_TTL_SECONDS = 365 * 24 * 60 * 60;

export type ChatAuthorRole = 'CLIENT' | 'ADVISOR' | 'ADMIN' | 'SYSTEM';

export interface ChatMessageDocument {
  readonly applicationId: string;
  readonly authorId: string | null;
  readonly authorRole: ChatAuthorRole;
  readonly body: string;
  readonly attachments: readonly {
    readonly documentId: string;
    readonly slot: string;
  }[];
  readonly createdAt: Date;
}

const CHAT_HISTORY_INDEXES: readonly MongoIndexSpecification[] = [
  {
    key: { createdAt: 1 },
    name: 'chat_history_ttl_1y',
    expireAfterSeconds: CHAT_HISTORY_TTL_SECONDS,
  },
  {
    key: { applicationId: 1, createdAt: 1 },
    name: 'chat_history_application_created',
  },
];

export const CHAT_HISTORY_DEFINITION: MongoCollectionDefinition<ChatMessageDocument> = {
  name: CHAT_HISTORY_COLLECTION,
  description: 'Historique des échanges client/conseiller (TTL 1 an).',
  indexes: CHAT_HISTORY_INDEXES,
};
