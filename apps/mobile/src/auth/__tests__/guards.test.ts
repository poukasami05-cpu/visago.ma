import { getAuthRedirect } from '../guards';

describe('getAuthRedirect', () => {
  it('waits for secure session restore before redirecting', () => {
    expect(getAuthRedirect('loading', '(auth)')).toBeNull();
    expect(getAuthRedirect('loading', '(tabs)')).toBeNull();
  });

  it('sends signed-out visitors from tabs to login', () => {
    expect(getAuthRedirect('unauthenticated', '(tabs)')).toBe('/(auth)/login');
    expect(getAuthRedirect('unauthenticated', '(auth)')).toBeNull();
  });

  it('sends signed-in users away from auth screens', () => {
    expect(getAuthRedirect('authenticated', '(auth)')).toBe('/(tabs)');
    expect(getAuthRedirect('authenticated', '(tabs)')).toBeNull();
  });
});
