const mysql = require('mysql2')

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    // MySQL 8 : autorise la récupération de la clé publique (BDD locale / réseau Docker interne)
    allowPublicKeyRetrieval: true,
    // Renvoie les dates telles quelles ("2026-12-02") au lieu d'objets Date décalés par le fuseau horaire
    dateStrings: true
})

db.connect((err) => {
    if (err) {
        throw err
    }
    console.log('Database Connected !')
})

module.exports = db
