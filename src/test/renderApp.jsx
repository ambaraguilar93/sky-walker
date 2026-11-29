import { act, render } from '@testing-library/react'
import { ApolloProvider } from '@apollo/client/react'
import { apolloClient } from '../services/graphql/apolloClient'
import { invalidarDestinos, invalidarDestino } from '../services/rest/destinosService'
import { destinos } from '../mocks/data/destinos'
import { router } from '../router'
import App from '../App'

// Renderiza la aplicación completa (router + Apollo) partiendo en una ruta.
export async function renderApp(ruta = '/', { buscar = '' } = {}) {
    // (Caché REST limpio) cada prueba vuelve a consultar al backend simulado
    invalidarDestinos()
    destinos.forEach((destino) => invalidarDestino(destino.id))

    // Parámetros de simulación en la URL (los lee el mock de MSW)
    window.history.replaceState(null, '', `/${buscar}`)

    // El router se crea una sola vez al importar la app, así que lo llevamos a la ruta pedida
    await act(() => router.navigate(ruta))

    return render(
        <ApolloProvider client={apolloClient}>
            <App />
        </ApolloProvider>
    )
}