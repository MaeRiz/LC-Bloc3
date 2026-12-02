const express = require('express')
const router = express.Router()
const db = require('./../services/database').promise()
const { authenticateToken } = require('./../services/auth')

const DUREE_MAX_JOURS = 30

// Toutes les routes emprunts nécessitent d'être connecté
router.use(authenticateToken)

// Emprunter un livre : { id_livre, date_retour_prevue: "AAAA-MM-JJ" }
router.post('/', async (req, res) => {
    const { id_livre, date_retour_prevue } = req.body

    // 1. La date de retour doit être entre demain et dans 30 jours
    const aujourdhui = new Date()
    aujourdhui.setHours(0, 0, 0, 0)
    const retour = new Date(date_retour_prevue + 'T00:00:00')
    const nbJours = Math.round((retour - aujourdhui) / (1000 * 60 * 60 * 24))
    if (isNaN(nbJours) || nbJours < 1 || nbJours > DUREE_MAX_JOURS) {
        return res.status(400).json({ message: `La date de retour doit être comprise entre demain et ${DUREE_MAX_JOURS} jours.` })
    }

    try {
        // 2. On réserve le livre SEULEMENT s'il est disponible
        //    (la condition dans le WHERE empêche deux emprunts simultanés du même livre)
        const [resultat] = await db.query(
            "UPDATE livres SET statut = 'emprunté' WHERE id = ? AND statut = 'disponible'",
            [id_livre]
        )
        if (resultat.affectedRows === 0) {
            return res.status(400).json({ message: "Ce livre n'est pas disponible." })
        }

        // 3. On enregistre l'emprunt pour l'utilisateur connecté
        await db.query(
            'INSERT INTO emprunts (id_utilisateur, id_livre, date_emprunt, date_retour_prevue) VALUES (?, ?, CURDATE(), ?)',
            [req.user.id, id_livre, date_retour_prevue]
        )
        res.status(201).json({ message: 'Livre emprunté' })
    } catch (err) {
        console.error(err)
        res.status(500).json({ message: 'Erreur serveur' })
    }
})

// Voir mes emprunts (historique), avec un indicateur "en_retard"
router.get('/me', async (req, res) => {
    try {
        const [emprunts] = await db.query(
            `SELECT e.id_emprunt, e.id_livre, l.titre, e.date_emprunt, e.date_retour_prevue, e.date_retour_effective,
                    (e.date_retour_effective IS NULL AND CURDATE() > e.date_retour_prevue) AS en_retard
             FROM emprunts e
             JOIN livres l ON l.id = e.id_livre
             WHERE e.id_utilisateur = ?
             ORDER BY e.date_emprunt DESC, e.id_emprunt DESC`,
            [req.user.id]
        )
        res.json(emprunts)
    } catch (err) {
        console.error(err)
        res.status(500).json({ message: 'Erreur serveur' })
    }
})

// Déclarer le retour d'un livre
router.put('/:id/retour', async (req, res) => {
    try {
        // 1. L'emprunt doit exister, appartenir à l'utilisateur connecté et ne pas être déjà rendu
        const [emprunts] = await db.query(
            'SELECT id_livre FROM emprunts WHERE id_emprunt = ? AND id_utilisateur = ? AND date_retour_effective IS NULL',
            [req.params.id, req.user.id]
        )
        if (emprunts.length === 0) {
            return res.status(404).json({ message: 'Emprunt introuvable ou déjà rendu.' })
        }

        // 2. On note la date de retour et le livre redevient disponible
        await db.query('UPDATE emprunts SET date_retour_effective = CURDATE() WHERE id_emprunt = ?', [req.params.id])
        await db.query("UPDATE livres SET statut = 'disponible' WHERE id = ?", [emprunts[0].id_livre])
        res.json({ message: 'Livre rendu' })
    } catch (err) {
        console.error(err)
        res.status(500).json({ message: 'Erreur serveur' })
    }
})

module.exports = router
