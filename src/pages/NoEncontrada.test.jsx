import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '../test/renderApp'

describe('Página NoEncontrada (404)', () => {
    test('una ruta inexistente muestra la página 404 con la ruta pedida', async () => {
        await renderApp('/ruta-que-no-existe')

        expect(screen.getByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument()
        expect(screen.getByText('/ruta-que-no-existe')).toBeInTheDocument()
        expect(document.title).toBe('Página no encontrada | Sky Walker')
    })

    test('"Ver destinos" lleva al catálogo', async () => {
        const user = userEvent.setup()
        await renderApp('/ruta-que-no-existe')

        await user.click(screen.getByRole('link', { name: 'Ver destinos' }))

        expect(await screen.findByRole('heading', { level: 1, name: 'Destinos' })).toBeInTheDocument()
    })
})