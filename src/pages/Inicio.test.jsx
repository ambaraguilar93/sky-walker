import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '../test/renderApp'

describe('Página Inicio', () => {
    test('muestra solo los destinos destacados de la API REST', async () => {
        await renderApp('/')

        const destacados = screen.getByRole('region', { name: 'Destinos destacados' })
        expect(within(destacados).getByText('Cargando destinos destacados...')).toBeInTheDocument()

        expect(await within(destacados).findByRole('heading', { name: 'París' })).toBeInTheDocument()
        expect(within(destacados).getByRole('heading', { name: 'Tokio' })).toBeInTheDocument()
        expect(within(destacados).getByRole('heading', { name: 'Cusco' })).toBeInTheDocument()
        expect(within(destacados).queryByRole('heading', { name: 'Roma' })).not.toBeInTheDocument()
        expect(document.title).toBe('Sky Walker – Agencia de viajes')
    })

    test('el botón de la portada lleva al catálogo', async () => {
        const user = userEvent.setup()
        await renderApp('/')

        const portada = screen.getByRole('heading', { level: 1 }).closest('section')
        await user.click(within(portada).getByRole('link', { name: 'Explorar destinos' }))

        expect(await screen.findByRole('heading', { level: 1, name: 'Destinos' })).toBeInTheDocument()
    })

    test('si la API falla muestra el error en la sección de destacados', async () => {
        await renderApp('/', { buscar: '?simular=500&api=rest' })

        const destacados = screen.getByRole('region', { name: 'Destinos destacados' })
        expect(await within(destacados).findByText('No pudimos cargar los destinos')).toBeInTheDocument()
    })
})