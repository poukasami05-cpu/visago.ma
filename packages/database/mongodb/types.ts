export interface MongoIndexSpecification {
  readonly key: Readonly<Record<string, 1 | -1>>;
  readonly name: string;
  readonly unique?: boolean;
  readonly expireAfterSeconds?: number;
}

export interface MongoCollectionDefinition<TDocument> {
  readonly name: string;
  readonly description: string;
  readonly indexes: readonly MongoIndexSpecification[];
  /** Type uniquement — aucun objet de collection n'est exporté à l'exécution. */
  readonly documentType?: TDocument;
}
