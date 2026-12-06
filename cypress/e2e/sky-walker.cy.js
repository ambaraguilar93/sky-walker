// Pruebas E2E de Sky Walker. 
// Los datos vienen de MSW (Service Worker), que simula la API REST (destinos)
// y la API GraphQL (vuelos y hoteles).

// Atajos para las secciones de la página de detalle
const seccionVuelos = () => cy.get('section[aria-labelledby="titulo-Vuelos"]')
const seccionHoteles = () => cy.get('section[aria-labelledby="titulo-Hoteles"]')

describe('Sky Walker - Pruebas E2E', () => {
    // Prueba 1: portada y navegación al catálogo
    it('la portada muestra los destinos destacados y lleva al catálogo', () => {
        cy.visit('/')

        cy.get('h1').should('be.visible')
        cy.get('nav[aria-label="Menú principal"]').within(() => {
            cy.contains('a', 'Inicio').should('have.attr', 'aria-current', 'page')
        })

        // Destacados que llegan desde la API REST
        cy.get('section[aria-labelledby="titulo-destacados"]').within(() => {
            cy.contains('h3', 'París').should('be.visible')
            cy.contains('Tokio').should('be.visible')
            cy.contains('Cusco').should('be.visible')
        })

        cy.contains('a', 'Explorar destinos').click()

        cy.url().should('include', '#/destinos')
        cy.contains('h1', 'Destinos').should('be.visible')
    })

    // Prueba 2: catálogo REST con búsqueda y filtro
    it('el catálogo permite buscar y filtrar destinos', () => {
        cy.visit('/#/destinos')

        cy.contains('8 de 8 destinos').should('be.visible')

        // Búsqueda sin importar mayúsculas ni tildes
        cy.get('#busqueda-destino').type('PARIS')
        cy.contains('1 de 8 destinos').should('be.visible')
        cy.contains('París').should('be.visible')

        // Filtro por país
        cy.get('#busqueda-destino').clear()
        cy.get('#filtro-pais').select('Japón')
        cy.contains('1 de 8 destinos').should('be.visible')
        cy.contains('Tokio').should('be.visible')

        // Sin resultados → limpiar filtros
        cy.get('#busqueda-destino').type('playa')
        cy.contains('No encontramos destinos con esos filtros').should('be.visible')
        cy.contains('button', 'Limpiar filtros').click()
        cy.contains('8 de 8 destinos').should('be.visible')
    })

    // Prueba 3: detalle del destino con vuelos y hoteles (GraphQL)
    it('desde el catálogo se abre el detalle con sus vuelos y hoteles', () => {
        cy.visit('/#/destinos')

        cy.contains('article', 'París').within(() => {
            cy.contains('a', 'Ver vuelos y hoteles').click()
        })

        cy.url().should('include', '#/destinos/paris')
        cy.contains('h1', 'París').should('be.visible')

        seccionVuelos().within(() => {
            cy.contains('Air France').should('be.visible')
            cy.contains('LATAM').should('be.visible')
            cy.contains('button', 'Sin disponibilidad').should('be.disabled')
        })

        seccionHoteles().within(() => {
            cy.contains('Hôtel Le Marais').should('be.visible')
        })

        cy.contains('Japan Airlines').should('not.exist')
    })

    // Prueba 4: armar el viaje y revisarlo en "Mi viaje" (estado global con Zustand)
    it('el usuario arma su viaje y lo revisa en "Mi viaje"', () => {
        cy.visit('/#/destinos/paris')

        seccionVuelos().contains('article', 'Air France').within(() => {
            cy.contains('button', '+ Agregar a mi viaje').click()
            cy.contains('button', '✓ En mi viaje').should('have.attr', 'aria-pressed', 'true')
        })

        seccionHoteles().contains('article', 'Hôtel Le Marais').within(() => {
            cy.contains('button', '+ Agregar a mi viaje').click()
        })

        cy.get('[aria-label="2 opciones guardadas"]').should('exist')

        cy.get('nav[aria-label="Menú principal"]').contains('a', 'Mi viaje').click()

        cy.contains('h1', 'Mi viaje').should('be.visible')
        cy.contains('Destino:').should('contain', 'París')
        cy.contains('Air France').should('be.visible')
        cy.contains('Hôtel Le Marais').should('be.visible')

        cy.get('button[aria-label="Aumentar pasajeros"]').click()
        cy.get('#pasajeros').should('have.value', '2')

        cy.contains('button', 'Vaciar viaje').click()
        cy.contains('Aún no has armado tu viaje').should('be.visible')
    })

    // Prueba 5: manejo de errores usando la simulación de MSW
    it('si la API REST falla se muestra un mensaje de error', () => {
        cy.visit('/?simular=500&api=rest#/destinos')

        cy.get('[role="status"]').should('contain', 'Simulación activa')
        cy.contains('No pudimos cargar los destinos').should('be.visible')
        cy.contains('button', 'Reintentar').should('be.visible')
    })

    // Prueba 6: ruta que no existe
    it('una ruta inexistente muestra la página de error y permite volver', () => {
        cy.visit('/#/pagina-que-no-existe')

        cy.contains('h1', 'Página no encontrada').should('be.visible')
        cy.contains('/pagina-que-no-existe').should('be.visible')

        cy.contains('a', 'Ver destinos').click()
        cy.contains('h1', 'Destinos').should('be.visible')
    })
})