import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderApp } from '../test/renderApp'

describe('Header (menú principal)', () => {
    test('el menú de escritorio marca la página actual', async () => {
        await renderApp('/destinos')

        const menu = screen.getByRole('navigation', { name: 'Menú principal' })
        expect(within(menu).getByRole('link', { name: 'Destinos' })).toHaveAttribute('aria-current', 'page')
        expect(within(menu).getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('aria-current')
    })

    test('el menú móvil se abre, navega y se cierra solo', async () => {
        const user = userEvent.setup()
        await renderApp('/')

        const botonMenu = screen.getByRole('button', { name: 'Abrir menú' })
        expect(botonMenu).toHaveAttribute('aria-expanded', 'false')

        await user.click(botonMenu)

        const menuMovil = screen.getByRole('navigation', { name: 'Menú principal móvil' })
        expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-expanded', 'true')

        await user.click(within(menuMovil).getByRole('link', { name: 'Mi viaje' }))

        expect(await screen.findByRole('heading', { level: 1, name: 'Mi viaje' })).toBeInTheDocument()
        expect(screen.queryByRole('navigation', { name: 'Menú principal móvil' })).not.toBeInTheDocument()
    })
})