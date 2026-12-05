import { describe, expect, it } from 'vitest';
import { PACKS, PACKS_BY_ID, RECOMMENDED_PACK_ID, VIP_PACK_ID, getPack, isPackId } from '../index';

describe('packs', () => {
  it('expose exactement les trois packs attendus', () => {
    expect(PACKS.map((pack) => pack.id)).toEqual(['standard', 'premium', 'gold']);
  });

  it('utilise les tarifs officiels', () => {
    expect(getPack('standard').priceMad).toBe(300);
    expect(getPack('premium').priceMad).toBe(500);
    expect(getPack('gold').priceMad).toBe(3000);
  });

  it('marque le premium comme recommandé et le gold comme VIP', () => {
    expect(getPack(RECOMMENDED_PACK_ID).recommended).toBe(true);
    expect(getPack(VIP_PACK_ID).vip).toBe(true);
    expect(PACKS.filter((pack) => pack.recommended)).toHaveLength(1);
    expect(PACKS.filter((pack) => pack.vip)).toHaveLength(1);
  });

  it('indexe tous les packs par identifiant', () => {
    expect(Object.keys(PACKS_BY_ID).sort()).toEqual(['gold', 'premium', 'standard']);
  });

  it('valide correctement les identifiants de pack', () => {
    expect(isPackId('premium')).toBe(true);
    expect(isPackId('vip')).toBe(false);
    expect(isPackId(undefined)).toBe(false);
  });

  it('n’a pas de tarif en doublon', () => {
    const prices = PACKS.map((pack) => pack.priceMad);
    expect(new Set(prices).size).toBe(prices.length);
  });
});
