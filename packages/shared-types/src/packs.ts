export const PACK_IDS = ['standard', 'premium', 'gold'] as const;

export type PackId = (typeof PACK_IDS)[number];

export interface Pack {
  readonly id: PackId;
  readonly name: string;
  readonly shortName: string;
  readonly priceMad: number;
  readonly recommended: boolean;
  readonly vip: boolean;
  readonly tagline: string;
  readonly includes: readonly string[];
}

export const PACKS: readonly Pack[] = [
  {
    id: 'standard',
    name: 'Pack Standard',
    shortName: 'Standard',
    priceMad: 300,
    recommended: false,
    vip: false,
    tagline: 'L’essentiel pour un dossier complet et vérifié.',
    includes: [
      'Remplissage du formulaire',
      'Réservation vol & hôtel',
      'Vérification du dossier',
      'Accompagnement WhatsApp',
    ],
  },
  {
    id: 'premium',
    name: 'Pack Premium',
    shortName: 'Premium',
    priceMad: 500,
    recommended: true,
    vip: false,
    tagline: 'Le suivi complet jusqu’à la décision.',
    includes: [
      'Tout le Pack Standard',
      'Traduction des documents',
      'Conseil & suivi jusqu’à la décision',
    ],
  },
  {
    id: 'gold',
    name: 'Pack Gold',
    shortName: 'Gold',
    priceMad: 3000,
    recommended: false,
    vip: true,
    tagline: 'Déléguez-nous 100 % de votre demande.',
    includes: [
      'Tout le Pack Premium',
      'Prise de rendez-vous',
      'Mandat signé',
      'Conseiller dédié prioritaire',
    ],
  },
];

export const PACKS_BY_ID: Readonly<Record<PackId, Pack>> = Object.freeze(
  PACKS.reduce<Record<PackId, Pack>>(
    (acc, pack) => {
      acc[pack.id] = pack;
      return acc;
    },
    {} as Record<PackId, Pack>,
  ),
);

export const RECOMMENDED_PACK_ID: PackId = 'premium';
export const VIP_PACK_ID: PackId = 'gold';

export function isPackId(value: unknown): value is PackId {
  return typeof value === 'string' && (PACK_IDS as readonly string[]).includes(value);
}

export function getPack(id: PackId): Pack {
  return PACKS_BY_ID[id];
}
