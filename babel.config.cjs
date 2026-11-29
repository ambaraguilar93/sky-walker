// Configuración de Babel usada solo por Jest (Vite no la necesita).
// Jest corre en CommonJS, así que Babel traduce el código moderno (ESM, JSX).

// Plugin propio: reemplaza `import.meta` (que no existe en CommonJS) por un objeto equivalente.
function reemplazarImportMeta() {
    return {
        visitor: {
            MetaProperty(path) {
                if (path.node.meta.name !== 'import' || path.node.property.name !== 'meta') return
                path.replaceWithSourceString(
                    "({ url: require('url').pathToFileURL(__filename).href, env: { MODE: 'test', BASE_URL: '/' } })"
                )
            },
        },
    }
}

module.exports = {
    env: {
        test: {
            presets: [
                ['@babel/preset-env', { targets: { node: 'current' } }],
                ['@babel/preset-react', { runtime: 'automatic' }],
            ],
            plugins: [reemplazarImportMeta],
        },
    },
}