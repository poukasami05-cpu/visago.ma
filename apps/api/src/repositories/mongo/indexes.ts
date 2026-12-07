import { AI_ANALYSIS_DEFINITION, AUDIT_LOG_DEFINITION } from '@visago/database';
import type { Db } from 'mongodb';

/** Crée les index (dont TTL) des collections Mongo du domaine Visago. */
export async function ensureMongoIndexes(db: Db): Promise<void> {
  await db
    .collection(AI_ANALYSIS_DEFINITION.name)
    .createIndexes(AI_ANALYSIS_DEFINITION.indexes.map((index) => ({ ...index })));
  await db
    .collection(AUDIT_LOG_DEFINITION.name)
    .createIndexes(AUDIT_LOG_DEFINITION.indexes.map((index) => ({ ...index })));
}
