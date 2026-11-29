import { act } from '@testing-library/react'
import { useViajeStore, contarElementos, calcularTotales } from './useViajeStore'
import { destinos } from '../mocks/data/destinos'
import { vuelos } from '../mocks/data/vuelos'
import { hoteles } from '../mocks/data/hoteles'

// Datos de prueba tomados de los mismos mocks que usa la app
const paris = destinos.find((d) => d.id === 'paris')
const tokio = destinos.find((d) => d.id === 'tokio')
const vueloParis = vuelos.find((v) => v.id === 'v1')
const hotelParis = hoteles.find((h) => h.id === 'h1')
const vueloTokio = vuelos.find((v) => v.id === 'v3')
const hotelTokio = hoteles.find((h) => h.id === 'h3')

// Atajos para leer el estado y llamar acciones del store fuera de un componente
const estado = () => useViajeStore.getState()
const ejecutar = (accion) => act(() => accion(estado()))

describe('useViajeStore (estado global de Mi viaje)', () => {
    // Cada prueba parte con el viaje vacío
    beforeEach(() => ejecutar((s) => s.vaciarViaje()))

    test('el estado inicial no tiene destino, vuelo ni hotel', () => {
        expect(estado()).toMatchObject({
            destino: null,
            vuelo: null,
            hotel: null,
            pasajeros: 1,
            noches: 7,
        })
    })

    describe('elegir opciones', () => {
        test('elegir un vuelo guarda el vuelo y un resumen del destino', () => {
            ejecutar((s) => s.elegirVuelo(paris, vueloParis))

            expect(estado().vuelo).toEqual(vueloParis)
            // Solo se guardan id, nombre, país y emoji (no la descripción ni actividades)
            expect(estado().destino).toEqual({
                id: 'paris',
                nombre: 'París',
                pais: 'Francia',
                emoji: paris.emoji,
            })
        })

        test('elegir un hotel del mismo destino mantiene el vuelo', () => {
            ejecutar((s) => s.elegirVuelo(paris, vueloParis))
            ejecutar((s) => s.elegirHotel(paris, hotelParis))

            expect(estado().vuelo).toEqual(vueloParis)
            expect(estado().hotel).toEqual(hotelParis)
            expect(estado().destino.id).toBe('paris')
        })

        test('elegir un vuelo del mismo destino mantiene el hotel', () => {
            ejecutar((s) => s.elegirHotel(paris, hotelParis))
            ejecutar((s) => s.elegirVuelo(paris, vueloParis))

            expect(estado().hotel).toEqual(hotelParis)
            expect(estado().vuelo).toEqual(vueloParis)
        })

        test('elegir un vuelo de otro destino reinicia el viaje y quita el hotel', () => {
            ejecutar((s) => s.elegirVuelo(paris, vueloParis))
            ejecutar((s) => s.elegirHotel(paris, hotelParis))
            ejecutar((s) => s.elegirVuelo(tokio, vueloTokio))

            expect(estado().destino.id).toBe('tokio')
            expect(estado().vuelo).toEqual(vueloTokio)
            expect(estado().hotel).toBeNull()
        })

        test('elegir un hotel de otro destino reinicia el viaje y quita el vuelo', () => {
            ejecutar((s) => s.elegirVuelo(paris, vueloParis))
            ejecutar((s) => s.elegirHotel(tokio, hotelTokio))

            expect(estado().destino.id).toBe('tokio')
            expect(estado().hotel).toEqual(hotelTokio)
            expect(estado().vuelo).toBeNull()
        })
    })

    describe('quitar opciones', () => {
        test('quitar el vuelo conserva el destino si todavía hay hotel', () => {
            ejecutar((s) => s.elegirVuelo(paris, vueloParis))
            ejecutar((s) => s.elegirHotel(paris, hotelParis))
            ejecutar((s) => s.quitarVuelo())

            expect(estado().vuelo).toBeNull()
            expect(estado().destino.id).toBe('paris')
        })

        test('quitar el único elemento (vuelo) deja el viaje sin destino', () => {
            ejecutar((s) => s.elegirVuelo(paris, vueloParis))
            ejecutar((s) => s.quitarVuelo())

            expect(estado().destino).toBeNull()
        })

        test('quitar el hotel conserva el destino si todavía hay vuelo', () => {
            ejecutar((s) => s.elegirVuelo(paris, vueloParis))
            ejecutar((s) => s.elegirHotel(paris, hotelParis))
            ejecutar((s) => s.quitarHotel())

            expect(estado().hotel).toBeNull()
            expect(estado().destino.id).toBe('paris')
        })

        test('quitar el único elemento (hotel) deja el viaje sin destino', () => {
            ejecutar((s) => s.elegirHotel(paris, hotelParis))
            ejecutar((s) => s.quitarHotel())

            expect(estado().destino).toBeNull()
        })
    })

    describe('pasajeros, noches y vaciar', () => {
        test('cambia la cantidad de pasajeros y de noches', () => {
            ejecutar((s) => s.cambiarPasajeros(3))
            ejecutar((s) => s.cambiarNoches(10))

            expect(estado().pasajeros).toBe(3)
            expect(estado().noches).toBe(10)
        })

        test('vaciar el viaje vuelve al estado inicial', () => {
            ejecutar((s) => s.elegirVuelo(paris, vueloParis))
            ejecutar((s) => s.elegirHotel(paris, hotelParis))
            ejecutar((s) => s.cambiarPasajeros(4))
            ejecutar((s) => s.vaciarViaje())

            expect(estado()).toMatchObject({ destino: null, vuelo: null, hotel: null, pasajeros: 1, noches: 7 })
        })
    })

    test('persiste solo los datos del viaje en localStorage', () => {
        ejecutar((s) => s.elegirVuelo(paris, vueloParis))
        ejecutar((s) => s.cambiarPasajeros(2))

        const guardado = JSON.parse(localStorage.getItem('sky-walker-mi-viaje'))

        expect(guardado.state).toEqual({
            destino: estado().destino,
            vuelo: vueloParis,
            hotel: null,
            pasajeros: 2,
            noches: 7,
        })
        // Las funciones (acciones) no se guardan
        expect(guardado.state.elegirVuelo).toBeUndefined()
    })
})

describe('contarElementos', () => {
    test.each([
        [null, null, 0],
        [vueloParis, null, 1],
        [null, hotelParis, 1],
        [vueloParis, hotelParis, 2],
    ])('vuelo=%p, hotel=%p → %i elementos', (vuelo, hotel, esperado) => {
        expect(contarElementos(vuelo, hotel)).toBe(esperado)
    })
})

describe('calcularTotales', () => {
    test('sin vuelo ni hotel todo es 0', () => {
        expect(calcularTotales({ vuelo: null, hotel: null, pasajeros: 2, noches: 5 })).toEqual({
            subtotalVuelo: 0,
            subtotalHotel: 0,
            total: 0,
        })
    })

    test('el vuelo se multiplica por pasajeros y el hotel por noches', () => {
        const totales = calcularTotales({ vuelo: vueloParis, hotel: hotelParis, pasajeros: 2, noches: 3 })

        expect(totales.subtotalVuelo).toBe(1250000 * 2)
        expect(totales.subtotalHotel).toBe(145000 * 3)
        expect(totales.total).toBe(2500000 + 435000)
    })

    test('solo con hotel, el total es el subtotal del hotel', () => {
        const totales = calcularTotales({ vuelo: null, hotel: hotelParis, pasajeros: 4, noches: 2 })

        expect(totales).toEqual({ subtotalVuelo: 0, subtotalHotel: 290000, total: 290000 })
    })
})