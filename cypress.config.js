import { defineConfig } from 'cypress'

// Configuración de Cypress para las pruebas E2E.
export default defineConfig({
    e2e: {
        baseUrl: 'http://localhost:5173/sky-walker/',
        specPattern: 'cypress/e2e/**/*.cy.js',
        supportFile: false,
        viewportWidth: 1280,
        viewportHeight: 800,
    },
})