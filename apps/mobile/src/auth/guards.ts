import type { AuthStatus } from './AuthProvider';

export type AuthRouteGroup = '(auth)' | '(tabs)';

export function getAuthRedirect(
  status: AuthStatus,
  routeGroup: AuthRouteGroup,
): '/(auth)/login' | '/(tabs)' | null {
  if (status === 'loading') {
    return null;
  }

  if (status === 'authenticated' && routeGroup === '(auth)') {
    return '/(tabs)';
  }

  if (status === 'unauthenticated' && routeGroup === '(tabs)') {
    return '/(auth)/login';
  }

  return null;
}
