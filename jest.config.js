const nextJest = require('next/jest')

// Date formatting tests must not depend on the machine time zone.
process.env.TZ = 'UTC'

const createJestConfig = nextJest({
  dir: './',
})

const customJestConfig = {
  testEnvironment: "jsdom",
  // Playwright runs the end-to-end tests in e2e/.
  testPathIgnorePatterns: ['<rootDir>/.next/', '<rootDir>/.next-e2e/', '<rootDir>/node_modules/', '<rootDir>/e2e/'],
  setupFilesAfterEnv: ['<rootDir>/jest/setupFilesAfterEnv.js'],
  // Every test starts with fresh mock call counts.
  clearMocks: true,
  // Order matters: styles and files are mapped before the @/ alias.
  moduleNameMapper: {
    '\\.(s?css)$': 'identity-obj-proxy',
    '\\.(jpg|jpeg|png|gif|eot|otf|webp|ttf|woff|woff2|mp4|webm|wav|mp3|m4a|aac|oga|pdf|svg|avif)$': '<rootDir>/jest/moduleMapper/fileMock.js',
    '^@/(.*)$': '<rootDir>/src/$1',
  }
}

module.exports = createJestConfig(customJestConfig)
