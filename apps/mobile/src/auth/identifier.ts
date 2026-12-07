import { emailSchema, phoneSchema } from '@visago/validation';

export type LoginIdentifier =
  | { readonly type: 'email'; readonly value: string }
  | { readonly type: 'phone'; readonly value: string };

export type LoginIdentifierParseResult =
  { readonly success: true; readonly data: LoginIdentifier } | { readonly success: false };

export function parseLoginIdentifier(value: string): LoginIdentifierParseResult {
  const email = emailSchema.safeParse(value);
  if (email.success) {
    return { success: true, data: { type: 'email', value: email.data } };
  }

  const phone = phoneSchema.safeParse(value);
  if (phone.success) {
    return { success: true, data: { type: 'phone', value: phone.data } };
  }

  return { success: false };
}
