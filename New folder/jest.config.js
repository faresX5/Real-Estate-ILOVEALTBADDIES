module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  setupFilesAfterEnv: ['<rootDir>/src/services/ai/__tests__/setup.ts'],
  collectCoverageFrom: [
    'src/services/ai/**/*.ts',
    '!src/services/ai/**/*.test.ts',
    '!src/services/ai/__tests__/**'
  ],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  verbose: true,
  testTimeout: 10000,
  // Suppress console output during tests
  silent: false,
  // Force exit after tests complete
  forceExit: true,
  // Detect open handles
  detectOpenHandles: false
};
