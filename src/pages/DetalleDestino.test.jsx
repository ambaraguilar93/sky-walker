import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { graphql } from 'msw/graphql'
import { server } from '../mocks/server'
import { renderApp } from '../test/renderApp'
import { MENSAJES_ERROR } from '../constants/mensajesError'

// Atajos para buscar dentro de cada sección de opciones
const seccionVuelos = () => screen.getByRole('region', { name: /vuelos/i })
const seccionHoteles = () => screen.getByRole('region', { name: /hoteles/i })

// Flujo del detalle, destino (REST) + vuelos y hoteles (GraphQL) + selección para Mi viaje
describe('Página DetalleDestino', () => {
    test('desde el catálogo se navega al detalle con sus vuelos y hoteles', async () => {
        const user = userEvent.setup()
        await renderApp('/destinos')

        const tarjetaParis = (await screen.findByRole('heading', { name: 'París' })).closest('article')
        await user.click(within(tarjetaParis).getByRole('link', { name: 'Ver vuelos y hoteles' }))

        // Datos del destino (REST)
        expect(await screen.findByRole('heading', { level: 1, name: 'París' })).toBeInTheDocument()
        expect(screen.getByText('Torre Eiffel')).toBeInTheDocument()

        // Vuelos y hoteles de París
        expect(await within(seccionVuelos()).findByText(/Air France/)).toBeInTheDocument()
        expect(within(seccionVuelos()).getByText(/LATAM/)).toBeInTheDocument()
        expect(await within(seccionHoteles()).findByText(/Hôtel Le Marais/)).toBeInTheDocument()
        expect(within(seccionHoteles()).getByText(/Grand Hôtel Opéra/)).toBeInTheDocument()

        // No aparecen opciones de otros destinos
        expect(screen.queryByText(/Japan Airlines/)).not.toBeInTheDocument()
    })

    test('muestra la disponibilidad y bloquea las opciones agotadas', async () => {
        await renderApp('/destinos/paris')

        const vuelos = await screen.findByRole('region', { name: /vuelos/i })
        await within(vuelos).findByText(/Air France/)

        expect(within(vuelos).getByText('12 asientos disponibles')).toBeInTheDocument()
        expect(within(vuelos).getByText('Agotado')).toBeInTheDocument()
        expect(within(vuelos).getByRole('button', { name: 'Sin disponibilidad' })).toBeDisabled()

        const hoteles = seccionHoteles()
        expect(await within(hoteles).findByText('¡Últimos 2!')).toBeInTheDocument()
        expect(within(hoteles).getByText('6 habitaciones disponibles')).toBeInTheDocument()
    })

    test('avisa cuando un destino no tiene vuelos u hoteles', async () => {
        await renderApp('/destinos/rio-de-janeiro')

        expect(await screen.findByText('No hay hoteles disponibles para este destino')).toBeInTheDocument()
        expect(within(seccionVuelos()).getByText(/GOL/)).toBeInTheDocument()
    })

    test('un destino inexistente muestra "Destino no encontrado" y permite volver', async () => {
        const user = userEvent.setup()
        await renderApp('/destinos/atlantida')

        expect(await screen.findByText('Destino no encontrado')).toBeInTheDocument()
        expect(screen.getByText(MENSAJES_ERROR.HTTP_404)).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Volver a destinos' }))

        expect(await screen.findByRole('heading', { level: 1, name: 'Destinos' })).toBeInTheDocument()
    })

    test('si falla la API REST del destino permite reintentar', async () => {
        const user = userEvent.setup()
        server.use(
            http.get('/api/destinos/:id', () => HttpResponse.json({}, { status: 500 }), { once: true })
        )
        await renderApp('/destinos/tokio')

        expect(await screen.findByText('No pudimos cargar el destino')).toBeInTheDocument()

        await user.click(screen.getByRole('button', { name: 'Reintentar' }))

        expect(await screen.findByRole('heading', { level: 1, name: 'Tokio' })).toBeInTheDocument()
    })

    test('si falla la consulta GraphQL de vuelos muestra el error y permite reintentar', async () => {
        const user = userEvent.setup()
        server.use(
            graphql.link('/graphql').query('VuelosPorDestino', () => HttpResponse.json({ errors: [{ message: 'Falla simulada' }] }), {
                once: true,
            })
        )
        await renderApp('/destinos/paris')

        const vuelos = await screen.findByRole('region', { name: /vuelos/i })
        expect(await within(vuelos).findByText('No pudimos cargar los vuelos')).toBeInTheDocument()
        expect(within(vuelos).getByText(MENSAJES_ERROR.GRAPHQL)).toBeInTheDocument()

        // Los hoteles no se ven afectados
        expect(await within(seccionHoteles()).findByText(/Hôtel Le Marais/)).toBeInTheDocument()

        await user.click(within(vuelos).getByRole('button', { name: 'Reintentar' }))

        expect(await within(vuelos).findByText(/Air France/)).toBeInTheDocument()
    })

    test('agrega y quita un vuelo de Mi viaje, y el contador del menú se actualiza', async () => {
        const user = userEvent.setup()
        await renderApp('/destinos/paris')

        const vuelos = await screen.findByRole('region', { name: /vuelos/i })
        const tarjetaAirFrance = (await within(vuelos).findByText(/Air France/)).closest('article')

        await user.click(within(tarjetaAirFrance).getByRole('button', { name: '+ Agregar a mi viaje' }))

        expect(within(tarjetaAirFrance).getByRole('button', { name: '✓ En mi viaje' }))
            .toHaveAttribute('aria-pressed', 'true')
        expect(screen.getAllByLabelText('1 opción guardada').length).toBeGreaterThan(0)

        // Agregar también un hotel del mismo destino
        const tarjetaHotel = (await within(seccionHoteles()).findByText(/Hôtel Le Marais/)).closest('article')
        await user.click(within(tarjetaHotel).getByRole('button', { name: '+ Agregar a mi viaje' }))
        expect(screen.getAllByLabelText('2 opciones guardadas').length).toBeGreaterThan(0)

        // Quitar el vuelo
        await user.click(within(tarjetaAirFrance).getByRole('button', { name: '✓ En mi viaje' }))
        expect(within(tarjetaAirFrance).getByRole('button', { name: '+ Agregar a mi viaje' })).toBeInTheDocument()
        expect(screen.getAllByLabelText('1 opción guardada').length).toBeGreaterThan(0)
    })

    describe('cambio de destino', () => {
        // Deja Mi viaje con un vuelo a París y luego abre el detalle de Tokio
        async function viajeAParisYVerTokio(user) {
            await renderApp('/destinos/paris')
            const vuelos = await screen.findByRole('region', { name: /vuelos/i })
            const tarjeta = (await within(vuelos).findByText(/Air France/)).closest('article')
            await user.click(within(tarjeta).getByRole('button', { name: '+ Agregar a mi viaje' }))

            await user.click(screen.getAllByRole('link', { name: /Tokio/ })[0]) // barra de destinos
            expect(await screen.findByRole('heading', { level: 1, name: 'Tokio' })).toBeInTheDocument()
        }

        test('muestra un aviso y pide confirmación; al cancelar se mantiene el viaje', async () => {
            const user = userEvent.setup()
            await viajeAParisYVerTokio(user)

            expect(screen.getByRole('note')).toHaveTextContent(/Tu viaje actual es a .*París/)

            const vuelos = seccionVuelos()
            const tarjeta = (await within(vuelos).findByText(/Japan Airlines/)).closest('article')
            await user.click(within(tarjeta).getByRole('button', { name: '+ Agregar a mi viaje' }))

            const dialogo = screen.getByRole('dialog', { name: '¿Reemplazar tu viaje?' })
            await user.click(within(dialogo).getByRole('button', { name: 'No, mantener París' }))

            expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
            expect(within(tarjeta).getByRole('button', { name: '+ Agregar a mi viaje' })).toBeInTheDocument()
            expect(screen.getByRole('note')).toBeInTheDocument() // el viaje sigue siendo a París
        })

        test('al confirmar, el viaje pasa a ser del nuevo destino', async () => {
            const user = userEvent.setup()
            await viajeAParisYVerTokio(user)

            const tarjeta = (await within(seccionVuelos()).findByText(/Japan Airlines/)).closest('article')
            await user.click(within(tarjeta).getByRole('button', { name: '+ Agregar a mi viaje' }))

            const dialogo = screen.getByRole('dialog', { name: '¿Reemplazar tu viaje?' })
            await user.click(within(dialogo).getByRole('button', { name: 'Sí, cambiar a Tokio' }))

            expect(within(tarjeta).getByRole('button', { name: '✓ En mi viaje' })).toBeInTheDocument()
            expect(screen.queryByRole('note')).not.toBeInTheDocument() // ya no hay viaje a otro destino
        })
    })
})