import { parseLoginIdentifier } from '../identifier';

describe('parseLoginIdentifier', () => {
  it.each([
    [' Samira.Example@Email.ma ', { type: 'email', value: 'samira.example@email.ma' }],
    ['06 12-34.56 78', { type: 'phone', value: '0612345678' }],
    ['+212 6 1234 5678', { type: 'phone', value: '+212612345678' }],
  ] as const)('normalizes %s', (input, expected) => {
    expect(parseLoginIdentifier(input)).toEqual({ success: true, data: expected });
  });

  it.each(['', 'not-an-email', '061234567', '0212345678'])(
    'rejects invalid identifier %s',
    (input) => {
      expect(parseLoginIdentifier(input)).toEqual({ success: false });
    },
  );
});
