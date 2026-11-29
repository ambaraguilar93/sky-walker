// Configuración de Jest
module.exports = {
    // jsdom simula el navegador, la versión "fixed" agrega fetch, Request, Response, etc. (los necesita MSW)
    testEnvironment: 'jest-fixed-jsdom',

    // Se ejecuta antes de cada archivo de pruebas (jest-dom + servidor MSW)
    setupFilesAfterEnv: ['<rootDir>/src/test/setupTests.js'],

    // Los imports de CSS se reemplazan por un objeto vacío
    moduleNameMapper: {
        '\\.css$': 'identity-obj-proxy',
    },

    // Babel traduce también las librerías que vienen solo en ESM
    transform: { '^.+\\.(m?js|jsx)$': 'babel-jest' },
    transformIgnorePatterns: [],

    // Archivos que cuentan para la cobertura
    collectCoverageFrom: [
        'src/**/*.{js,jsx}',
        '!src/main.jsx',
        '!src/mocks/browser.js',
        '!src/test/**',
    ],
}