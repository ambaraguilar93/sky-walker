import { render, screen } from '@testing-library/react'
import { obtenerDestinos } from '../services/rest/destinosService'
import { apolloClient } from '../services/graphql/apolloClient'
import { VUELOS_POR_DESTINO } from '../services/graphql/queries'

// Pruebas que confirman que Jest, RTL y MSW quedaron bien configurados
describe('Configuración de pruebas', () => {
    test('MSW responde la API REST de destinos', async () => {
        const destinos = await obtenerDestinos()
        expect(destinos.length).toBeGreaterThan(0)
    })

    test('MSW responde la API GraphQL de vuelos', async () => {
        const { data } = await apolloClient.query({
            query: VUELOS_POR_DESTINO,
            variables: { destinoId: 'no-existe' },
        })
        expect(data.vuelos).toEqual([])
    })

    test('React Testing Library renderiza componentes', () => {
        render(<h1>Sky Walker</h1>)
        expect(screen.getByRole('heading', { name: /sky walker/i })).toBeInTheDocument()
    })
})