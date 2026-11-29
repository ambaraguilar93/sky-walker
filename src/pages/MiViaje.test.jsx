import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '../test/renderApp'
import { useViajeStore } from '../store/useViajeStore'
import { formatoPrecio } from '../utils/formato'
import { destinos } from '../mocks/data/destinos'
import { vuelos } from '../mocks/data/vuelos'
import { hoteles } from '../mocks/data/hoteles'

const paris = destinos.find((d) => d.id === 'paris')
const vueloAirFrance = vuelos.find((v) => v.id === 'v1') // 1.250.000
const hotelMarais = hoteles.find((h) => h.id === 'h1') // 145.000 por noche

// Prepara Mi viaje directamente en el store (como si el usuario ya hubiera elegido)
function armarViaje({ vuelo = vueloAirFrance, hotel = hotelMarais } = {}) {
    act(() => {
        const { elegirVuelo, elegirHotel } = useViajeStore.getState()
        if (vuelo) elegirVuelo(paris, vuelo)
        if (hotel) elegirHotel(paris, hotel)
    })
}

// Devuelve el texto del total que muestra el resumen de costos
const totalMostrado = () =>
    within(screen.getByRole('region', { name: 'Costo estimado' })).getByText('Total').nextElementSibling

describe('Página MiViaje', () => {
    test('sin opciones elegidas invita a explorar destinos', async () => {
        await renderApp('/mi-viaje')

        expect(screen.getByText('Aún no has armado tu viaje')).toBeInTheDocument()
        expect(screen.getByRole('link', { name: 'Explorar destinos' })).toHaveAttribute('href', '#/destinos')
    })

    test('muestra el destino, las opciones elegidas y el costo estimado', async () => {
        armarViaje()
        await renderApp('/mi-viaje')

        expect(screen.getByText(/Destino:/)).toHaveTextContent('París')
        expect(within(screen.getByRole('region', { name: /vuelo/i })).getByText(/Air France/)).toBeInTheDocument()
        expect(within(screen.getByRole('region', { name: /hotel/i })).getByText(/Hôtel Le Marais/)).toBeInTheDocument()

        // 1 pasajero y 7 noches (valores iniciales): 1.250.000 + 145.000 × 7
        expect(totalMostrado()).toHaveTextContent(formatoPrecio(1250000 + 145000 * 7))
    })

    test('cambiar pasajeros y noches recalcula el total', async () => {
        const user = userEvent.setup()
        armarViaje()
        await renderApp('/mi-viaje')

        // No se puede bajar de 1 pasajero
        expect(screen.getByRole('button', { name: 'Disminuir pasajeros' })).toBeDisabled()

        await user.click(screen.getByRole('button', { name: 'Aumentar pasajeros' }))
        expect(screen.getByLabelText('Pasajeros')).toHaveValue(2)

        // Bajar de 7 a 3 noches
        const disminuirNoches = screen.getByRole('button', { name: 'Disminuir noches de hotel' })
        for (let i = 0; i < 4; i++) await user.click(disminuirNoches)
        expect(screen.getByLabelText('Noches de hotel')).toHaveValue(3)

        // 1.250.000 × 2 pasajeros + 145.000 × 3 noches
        expect(totalMostrado()).toHaveTextContent(formatoPrecio(1250000 * 2 + 145000 * 3))
    })

    test('quitar el vuelo deja un aviso para elegir otro', async () => {
        const user = userEvent.setup()
        armarViaje()
        await renderApp('/mi-viaje')

        const seccionVuelo = screen.getByRole('region', { name: /vuelo/i })
        await user.click(within(seccionVuelo).getByRole('button', { name: 'Quitar' }))

        expect(within(seccionVuelo).getByText('Aún no eliges un vuelo.')).toBeInTheDocument()
        expect(within(seccionVuelo).getByRole('link', { name: 'Ver opciones' }))
            .toHaveAttribute('href', '#/destinos/paris')
        expect(totalMostrado()).toHaveTextContent(formatoPrecio(145000 * 7))
    })

    test('quitar el hotel deja un aviso para elegir otro', async () => {
        const user = userEvent.setup()
        armarViaje()
        await renderApp('/mi-viaje')

        const seccionHotel = screen.getByRole('region', { name: /hotel/i })
        await user.click(within(seccionHotel).getByRole('button', { name: 'Quitar' }))

        expect(within(seccionHotel).getByText('Aún no eliges un hotel.')).toBeInTheDocument()
    })

    test('"Vaciar viaje" elimina todo y vuelve al estado vacío', async () => {
        const user = userEvent.setup()
        armarViaje()
        await renderApp('/mi-viaje')

        await user.click(screen.getByRole('button', { name: 'Vaciar viaje' }))

        expect(screen.getByText('Aún no has armado tu viaje')).toBeInTheDocument()
        expect(screen.queryByLabelText(/opci(ón|ones) guardadas?/)).not.toBeInTheDocument()
    })

    test('flujo completo: elegir en el detalle y revisar el viaje desde el menú', async () => {
        const user = userEvent.setup()
        await renderApp('/destinos/paris')

        const vuelos = await screen.findByRole('region', { name: /vuelos/i })
        const tarjetaVuelo = (await within(vuelos).findByText(/Air France/)).closest('article')
        await user.click(within(tarjetaVuelo).getByRole('button', { name: '+ Agregar a mi viaje' }))

        // Ir a Mi viaje desde el menú principal
        const menu = screen.getByRole('navigation', { name: 'Menú principal' })
        await user.click(within(menu).getByRole('link', { name: /Mi viaje/ }))

        expect(await screen.findByRole('heading', { level: 1, name: 'Mi viaje' })).toBeInTheDocument()
        expect(screen.getByText(/Air France/)).toBeInTheDocument()
        expect(screen.getByText('Aún no eliges un hotel.')).toBeInTheDocument()
        expect(totalMostrado()).toHaveTextContent(formatoPrecio(1250000))
    })
})