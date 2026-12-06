import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PanelSimulacion from './PanelSimulacion'
import { navegarA } from '../../utils/navegacion'

// El panel recarga la página con otra URL, en las pruebas solo revisamos a qué URL iría.
jest.mock('../../utils/navegacion', () => ({ navegarA: jest.fn() }))

// Deja en la URL los parámetros que lee el hook useSimulacion
function irA(buscar) {
    window.history.replaceState(null, '', `/${buscar}`)
}

// Devuelve la URL que el panel pidió abrir
function urlPedida() {
    return new URL(navegarA.mock.calls[0][0])
}

describe('PanelSimulacion (demo de errores)', () => {
    afterEach(() => {
        navegarA.mockClear()
        irA('')
    })

    test('sin simulación el panel parte cerrado', () => {
        irA('')
        render(<PanelSimulacion />)

        expect(screen.getByText(/simular errores/i).closest('details')).not.toHaveAttribute('open')
    })

    test('con una simulación activa el panel parte abierto y marca la API', () => {
        irA('?simular=500&api=rest')
        render(<PanelSimulacion />)

        expect(screen.getByText(/simular errores/i).closest('details')).toHaveAttribute('open')
        expect(screen.getByLabelText('Afectar a:')).toHaveValue('rest')
    })

    test('elegir un error lo agrega a la URL con la API seleccionada', async () => {
        const user = userEvent.setup()
        irA('')
        render(<PanelSimulacion />)

        await user.selectOptions(screen.getByLabelText('Afectar a:'), 'rest')
        await user.click(screen.getByRole('button', { name: '404' }))

        expect(urlPedida().searchParams.get('simular')).toBe('404')
        expect(urlPedida().searchParams.get('api')).toBe('rest')
    })

    test('el error GraphQL siempre afecta solo a GraphQL', async () => {
        const user = userEvent.setup()
        irA('')
        render(<PanelSimulacion />)

        await user.click(screen.getByRole('button', { name: 'Error GraphQL' }))

        expect(urlPedida().searchParams.get('api')).toBe('graphql')
    })

    test('"Sin errores" quita la simulación de la URL', async () => {
        const user = userEvent.setup()
        irA('?simular=500&api=rest')
        render(<PanelSimulacion />)

        await user.click(screen.getByRole('button', { name: 'Sin errores' }))

        expect(urlPedida().searchParams.has('simular')).toBe(false)
        expect(urlPedida().searchParams.has('api')).toBe(false)
    })
})