require('dotenv').config()
const express = require('express')
const server = require('./server')

const app = express()
const port = process.env.PORT || 3000

// En production, l'application est derrière le proxy de Coolify :
// on lui fait confiance pour connaître la vraie IP du visiteur (utile pour le rate limiter)
if (process.env.NODE_ENV === 'production') {
    app.set('trust proxy', 1)
}

app.use('/', server)

app.listen(port, () => {
    console.info(`Serveur démarré sur http://localhost:${port}`)
})
