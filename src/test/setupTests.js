// Configuración global de las pruebas
import '@testing-library/jest-dom'
import { act } from '@testing-library/react'
import { server } from '../mocks/server'
import { apolloClient } from '../services/graphql/apolloClient'
import { useViajeStore } from '../store/useViajeStore'

// jsdom no implementa scrollTo (lo usa ScrollRestoration de React Router al navegar)
window.scrollTo = () => { }

// jsdom no implementa los métodos del <dialog> (los usa ModalConfirmacion).
if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () {
        this.setAttribute('open', '')
    }
    HTMLDialogElement.prototype.close = function () {
        this.removeAttribute('open')
    }
}

// Levanta el backend simulado antes de todas las pruebas
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))

// Después de cada prueba quita handlers temporales y limpia el estado guardado
afterEach(async () => {
    server.resetHandlers()
    act(() => useViajeStore.getState().vaciarViaje())
    localStorage.clear()
    await apolloClient.clearStore()
})

// Apaga el backend simulado al terminar
afterAll(() => server.close())