// Tests de l'API emprunts (base de données locale)
// Lancement : npm test
require('dotenv').config()
const { test, before, after } = require('node:test')
const assert = require('node:assert')
const express = require('express')
const request = require('supertest')
const server = require('../server')
const db = require('../services/database').promise()

// Application de test (sans app.listen)
const app = express()
app.use('/', server)

// Date dans n jours au format "AAAA-MM-JJ"
const dansNJours = (n) => {
    const d = new Date()
    d.setDate(d.getDate() + n)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const EMAIL_A = 'test-emprunt-a@test.com'
const EMAIL_B = 'test-emprunt-b@test.com'
const MOT_DE_PASSE = 'motdepasse'
let alice, bob   // utilisateurs connectés (gardent leur cookie)
let idLivre      // livre de test
let idEmprunt

// Supprime les données de test (les emprunts sont supprimés en cascade)
async function nettoyer() {
    await db.query('DELETE FROM utilisateurs WHERE email IN (?, ?)', [EMAIL_A, EMAIL_B])
    await db.query("DELETE FROM livres WHERE isbn = 'TEST-EMPRUNT'")
}

before(async () => {
    await nettoyer()
    // Un livre disponible
    const [resultat] = await db.query(
        "INSERT INTO livres (titre, auteur, date_publication, isbn, description, statut, photo_url) VALUES ('Livre de test', 'Test', '2024-01-01', 'TEST-EMPRUNT', 'Test', 'disponible', '')"
    )
    idLivre = resultat.insertId
    // Deux utilisateurs inscrits et connectés
    alice = request.agent(app)
    bob = request.agent(app)
    for (const [agent, email] of [[alice, EMAIL_A], [bob, EMAIL_B]]) {
        await agent.post('/api/users/register').send({ name: 'Test', prenom: 'Test', email, password: MOT_DE_PASSE })
        await agent.post('/api/users/login').send({ email, password: MOT_DE_PASSE })
    }
})

after(async () => {
    await nettoyer()
    await db.end()
})

test('refuse un emprunt sans être connecté', async () => {
    const res = await request(app).post('/api/emprunts').send({ id_livre: idLivre, date_retour_prevue: dansNJours(10) })
    assert.strictEqual(res.status, 401)
})

test('refuse une date de retour au-delà de 30 jours', async () => {
    const res = await alice.post('/api/emprunts').send({ id_livre: idLivre, date_retour_prevue: dansNJours(31) })
    assert.strictEqual(res.status, 400)
})

test("refuse une date de retour aujourd'hui ou dans le passé", async () => {
    const res = await alice.post('/api/emprunts').send({ id_livre: idLivre, date_retour_prevue: dansNJours(0) })
    assert.strictEqual(res.status, 400)
})

test('emprunte un livre disponible', async () => {
    const res = await alice.post('/api/emprunts').send({ id_livre: idLivre, date_retour_prevue: dansNJours(30) })
    assert.strictEqual(res.status, 201)
    const [livres] = await db.query('SELECT statut FROM livres WHERE id = ?', [idLivre])
    assert.strictEqual(livres[0].statut, 'emprunté')
})

test('refuse un livre déjà emprunté', async () => {
    const res = await bob.post('/api/emprunts').send({ id_livre: idLivre, date_retour_prevue: dansNJours(10) })
    assert.strictEqual(res.status, 400)
})

test("affiche l'emprunt dans l'historique de l'emprunteur uniquement", async () => {
    const resAlice = await alice.get('/api/emprunts/me')
    assert.strictEqual(resAlice.status, 200)
    assert.strictEqual(resAlice.body.length, 1)
    assert.strictEqual(resAlice.body[0].date_retour_prevue, dansNJours(30))
    idEmprunt = resAlice.body[0].id_emprunt

    const resBob = await bob.get('/api/emprunts/me')
    assert.strictEqual(resBob.body.length, 0)
})

test("refuse qu'un autre utilisateur rende le livre", async () => {
    const res = await bob.put(`/api/emprunts/${idEmprunt}/retour`)
    assert.strictEqual(res.status, 404)
})

test("rend le livre, qui redevient disponible", async () => {
    const res = await alice.put(`/api/emprunts/${idEmprunt}/retour`)
    assert.strictEqual(res.status, 200)
    const [livres] = await db.query('SELECT statut FROM livres WHERE id = ?', [idLivre])
    assert.strictEqual(livres[0].statut, 'disponible')
})

test('refuse de rendre deux fois le même livre', async () => {
    const res = await alice.put(`/api/emprunts/${idEmprunt}/retour`)
    assert.strictEqual(res.status, 404)
})

test('signale un emprunt en retard', async () => {
    // Emprunt commencé il y a 40 jours, retour prévu il y a 10 jours
    await db.query(
        "INSERT INTO emprunts (id_utilisateur, id_livre, date_emprunt, date_retour_prevue) SELECT id, ?, ?, ? FROM utilisateurs WHERE email = ?",
        [idLivre, dansNJours(-40), dansNJours(-10), EMAIL_B]
    )
    const res = await bob.get('/api/emprunts/me')
    assert.strictEqual(res.body[0].en_retard, 1)
})
