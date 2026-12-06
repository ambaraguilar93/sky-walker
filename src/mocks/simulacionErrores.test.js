import { aplicarSimulacion } from './simulacionErrores'

// Deja en la URL los parámetros que lee el módulo de simulación
function irA(buscar) {
    window.history.replaceState(null, '', `/${buscar}`)
}

describe('aplicarSimulacion (errores simulados de MSW)', () => {
    afterEach(() => irA(''))

    test('sin parámetros en la URL no simula nada', async () => {
        irA('')
        expect(await aplicarSimulacion('rest')).toBeUndefined()
    })

    test('no afecta a una API distinta de la elegida', async () => {
        irA('?simular=500&api=graphql')
        expect(await aplicarSimulacion('rest')).toBeUndefined()
    })

    test.each([
        ['404', 404],
        ['500', 500],
    ])('simular=%s responde con status %i', async (simular, status) => {
        irA(`?simular=${simular}`)
        const respuesta = await aplicarSimulacion('rest')
        expect(respuesta.status).toBe(status)
    })

    test('simular=red devuelve un error de red', async () => {
        irA('?simular=red')
        const respuesta = await aplicarSimulacion('rest')
        expect(respuesta.type).toBe('error')
    })

    test('simular=json devuelve un JSON mal formado', async () => {
        irA('?simular=json')
        const respuesta = await aplicarSimulacion('rest')
        await expect(respuesta.json()).rejects.toThrow()
    })

    test('simular=graphql solo afecta a la API GraphQL', async () => {
        irA('?simular=graphql')
        expect(await aplicarSimulacion('rest')).toBeUndefined()

        const respuesta = await aplicarSimulacion('graphql')
        const cuerpo = await respuesta.json()
        expect(cuerpo.errors[0].message).toMatch(/GraphQL/)
    })

    test('un valor desconocido no simula nada', async () => {
        irA('?simular=otro')
        expect(await aplicarSimulacion('rest')).toBeUndefined()
    })
})