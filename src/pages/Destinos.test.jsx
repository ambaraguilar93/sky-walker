import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '../mocks/server'
import { renderApp } from '../test/renderApp'
import { MENSAJES_ERROR } from '../constants/mensajesError'

// Flujo completo del catálogo: REST (MSW) → lista → búsqueda/filtro → errores
describe('Página Destinos', () => {
    test('muestra la carga y luego el catálogo que viene de la API REST', async () => {
        await renderApp('/destinos')

        // Mientras llega la respuesta se ve el indicador de carga
        expect(screen.getAllByText('Cargando destinos...').length).toBeGreaterThan(0)

        // Llegan los 8 destinos del mock
        expect(await screen.findByText('8 de 8 destinos')).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'París' })).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'San Pedro de Atacama' })).toBeInTheDocument()

        // Cada tarjeta enlaza a su detalle
        const tarjetaParis = screen.getByRole('heading', { name: 'París' }).closest('article')
        expect(within(tarjetaParis).getByRole('link', { name: 'Ver vuelos y hoteles' }))
            .toHaveAttribute('href', '#/destinos/paris')
    })

    test('busca por texto sin importar mayúsculas ni tildes', async () => {
        const user = userEvent.setup()
        await renderApp('/destinos')
        await screen.findByText('8 de 8 destinos')

        await user.type(screen.getByLabelText('Buscar destino o actividad'), 'PARIS')

        expect(screen.getByText('1 de 8 destinos')).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'París' })).toBeInTheDocument()
        expect(screen.queryByRole('heading', { name: 'Tokio' })).not.toBeInTheDocument()
    })

    test('busca también por actividad', async () => {
        const user = userEvent.setup()
        await renderApp('/destinos')
        await screen.findByText('8 de 8 destinos')

        await user.type(screen.getByLabelText('Buscar destino o actividad'), 'machu picchu')

        expect(screen.getByText('1 de 8 destinos')).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'Cusco' })).toBeInTheDocument()
    })

    test('filtra por país', async () => {
        const user = userEvent.setup()
        await renderApp('/destinos')
        await screen.findByText('8 de 8 destinos')

        await user.selectOptions(screen.getByLabelText('País'), 'Japón')

        expect(screen.getByText('1 de 8 destinos')).toBeInTheDocument()
        expect(screen.getByRole('heading', { name: 'Tokio' })).toBeInTheDocument()
    })

    test('sin resultados muestra un aviso y permite limpiar los filtros', async () => {
        const user = userEvent.setup()
        await renderApp('/destinos')
        await screen.findByText('8 de 8 destinos')

        await user.selectOptions(screen.getByLabelText('País'), 'Japón')
        await user.type(screen.getByLabelText('Buscar destino o actividad'), 'playa')

        expect(screen.getByText('No encontramos destinos con esos filtros')).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }))

        expect(screen.getByText('8 de 8 destinos')).toBeInTheDocument()
        expect(screen.getByLabelText('Buscar destino o actividad')).toHaveValue('')
        expect(screen.getByLabelText('País')).toHaveValue('')
    })

    test('si la API falla (500) muestra el error y "Reintentar" vuelve a cargar', async () => {
        const user = userEvent.setup()

        // Handler temporal: SOLO la primera petición responde 500, la siguiente usa el handler normal
        server.use(
            http.get('/api/destinos', () => HttpResponse.json({}, { status: 500 }), { once: true })
        )
        await renderApp('/destinos')

        expect(await screen.findByText('No pudimos cargar los destinos')).toBeInTheDocument()
        expect(screen.getAllByText(new RegExp(MENSAJES_ERROR.HTTP_500)).length).toBeGreaterThan(0)

        await user.click(screen.getByRole('button', { name: 'Reintentar' }))

        expect(await screen.findByText('8 de 8 destinos')).toBeInTheDocument()
    })

    test('con la simulación "sin conexión" (?simular=red) avisa que no hay conexión', async () => {
        await renderApp('/destinos', { buscar: '?simular=red&api=rest' })

        expect(await screen.findByText('No pudimos cargar los destinos')).toBeInTheDocument()
        expect(screen.getAllByText(new RegExp(MENSAJES_ERROR.RED)).length).toBeGreaterThan(0)

        // El aviso de simulación activa aparece bajo el header
        expect(screen.getByText(/Simulación activa/)).toBeInTheDocument()
    })
})