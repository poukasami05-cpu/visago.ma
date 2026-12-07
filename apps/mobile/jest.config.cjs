module.exports = {
  preset: 'jest-expo',
  clearMocks: true,
  moduleNameMapper: {
    '^@visago/shared-types$': '<rootDir>/../../packages/shared-types/src/index.ts',
    '^@visago/validation$': '<rootDir>/../../packages/validation/src/index.ts',
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testPathIgnorePatterns: ['<rootDir>/node_modules/', '<rootDir>/.expo/'],
};
