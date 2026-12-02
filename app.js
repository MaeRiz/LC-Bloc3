require('dotenv').config()
const express = require('express')
const server = require('./server')

const app = express()
const port = process.env.PORT || 3000

app.use('/', server)

app.listen(port, () => {
    console.info(`Serveur démarré sur http://localhost:${port}`)
})
