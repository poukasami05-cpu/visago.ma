import type { fr } from './fr';

type DeepStrings<T> = T extends string
  ? string
  : T extends readonly (infer Item)[]
    ? readonly DeepStrings<Item>[]
    : T extends object
      ? { [Key in keyof T]: DeepStrings<T[Key]> }
      : never;

export type Messages = DeepStrings<typeof fr>;
