import { setupServer } from 'msw/node'
import { handlers } from './handlers'

// Servidor de MSW para Jest (Node). Usa los mismos handlers que el navegador.
export const server = setupServer(...handlers)