import { describe, expect, it } from 'vitest';
import {
  APPLICATION_STATUSES,
  canTransition,
  getAllowedTransitions,
  isApplicationStatus,
  isFinalStatus,
} from '../index';

describe('machine à états du dossier', () => {
  it('autorise le chemin nominal complet', () => {
    expect(canTransition('SUBMITTED', 'AI_REVIEWING')).toBe(true);
    expect(canTransition('AI_REVIEWING', 'ADVISOR_REVIEW')).toBe(true);
    expect(canTransition('ADVISOR_REVIEW', 'READY_FOR_DEPOSIT')).toBe(true);
    expect(canTransition('READY_FOR_DEPOSIT', 'COMPLETED')).toBe(true);
  });

  it('autorise action requise puis retour en revue', () => {
    expect(canTransition('ADVISOR_REVIEW', 'ACTION_REQUIRED')).toBe(true);
    expect(canTransition('ACTION_REQUIRED', 'ADVISOR_REVIEW')).toBe(true);
  });

  it('autorise la clôture depuis tout état non final', () => {
    for (const status of APPLICATION_STATUSES) {
      if (!isFinalStatus(status)) {
        expect(canTransition(status, 'CLOSED')).toBe(true);
      }
    }
  });

  it('refuse les transitions invalides', () => {
    expect(canTransition('SUBMITTED', 'COMPLETED')).toBe(false);
    expect(canTransition('COMPLETED', 'SUBMITTED')).toBe(false);
    expect(canTransition('CLOSED', 'ADVISOR_REVIEW')).toBe(false);
    expect(canTransition('READY_FOR_DEPOSIT', 'ACTION_REQUIRED')).toBe(false);
  });

  it('considère COMPLETED et CLOSED comme finaux', () => {
    expect(isFinalStatus('COMPLETED')).toBe(true);
    expect(isFinalStatus('CLOSED')).toBe(true);
    expect(isFinalStatus('ADVISOR_REVIEW')).toBe(false);
  });

  it('expose les prochains états autorisés', () => {
    expect(getAllowedTransitions('ADVISOR_REVIEW')).toEqual([
      'ACTION_REQUIRED',
      'READY_FOR_DEPOSIT',
      'CLOSED',
    ]);
    expect(getAllowedTransitions('COMPLETED')).toEqual([]);
  });

  it('type-guard sur les statuts', () => {
    expect(isApplicationStatus('AI_REVIEWING')).toBe(true);
    expect(isApplicationStatus('PENDING')).toBe(false);
  });
});
