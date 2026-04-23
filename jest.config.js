module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.js'],
  moduleNameMapper: {
    '^@core/(.*)$': '<rootDir>/src/renderer/core/$1',
    '^@modules/(.*)$': '<rootDir>/src/renderer/modules/$1',
    '^@ui/(.*)$': '<rootDir>/src/renderer/ui/$1',
    '^@shared/(.*)$': '<rootDir>/src/shared/$1'
  },
  setupFiles: ['<rootDir>/tests/setup.js'],
  collectCoverage: true,
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov'],
  verbose: true
};
