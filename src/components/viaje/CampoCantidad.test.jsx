import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import CampoCantidad from './CampoCantidad'

// Prueba unitaria: el componente no conoce el store, solo avisa el nuevo valor por onCambiar.
function renderCampo(props = {}) {
    const onCambiar = jest.fn()
    render(<CampoCantidad id="pasajeros" etiqueta="Pasajeros" valor={2} minimo={1} maximo={3} onCambiar={onCambiar} {...props} />)
    return onCambiar
}

describe('CampoCantidad', () => {
    test('muestra la etiqueta asociada al campo y el valor actual', () => {
        renderCampo()
        expect(screen.getByLabelText('Pasajeros')).toHaveValue(2)
    })

    test('los botones + y − informan el valor siguiente y el anterior', async () => {
        const user = userEvent.setup()
        const onCambiar = renderCampo()

        await user.click(screen.getByRole('button', { name: 'Aumentar pasajeros' }))
        await user.click(screen.getByRole('button', { name: 'Disminuir pasajeros' }))

        expect(onCambiar).toHaveBeenNthCalledWith(1, 3)
        expect(onCambiar).toHaveBeenNthCalledWith(2, 1)
    })

    test('deshabilita "−" en el mínimo y "+" en el máximo', () => {
        const { rerender } = render(
            <CampoCantidad id="c" etiqueta="Noches" valor={1} minimo={1} maximo={3} onCambiar={() => { }} />
        )
        expect(screen.getByRole('button', { name: 'Disminuir noches' })).toBeDisabled()
        expect(screen.getByRole('button', { name: 'Aumentar noches' })).toBeEnabled()

        rerender(<CampoCantidad id="c" etiqueta="Noches" valor={3} minimo={1} maximo={3} onCambiar={() => { }} />)
        expect(screen.getByRole('button', { name: 'Aumentar noches' })).toBeDisabled()
    })

    test('al escribir, ajusta el valor dentro de los límites', async () => {
        const user = userEvent.setup()
        const onCambiar = renderCampo({ valor: 1 })

        // Se escribe "9" después del "1" → 19, que supera el máximo (3)
        await user.type(screen.getByLabelText('Pasajeros'), '9')

        expect(onCambiar).toHaveBeenLastCalledWith(3)
    })
})