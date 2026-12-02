const express = require('express')
const router = express.Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const db = require('./../services/database')
const { JWT_SECRET, authenticateToken, isAdmin } = require('./../services/auth')


router
.get('/',authenticateToken, isAdmin, (_, res) => {
    // On liste les colonnes pour ne jamais renvoyer le mot de passe haché
    const sql = 'SELECT id, nom, prenom, email, date_inscription, role FROM utilisateurs'
    db.query(sql, (err, results) => {
        if (err) return res.status(500).send('Erreur serveur')
        res.json(results)
    })
})

.post('/register', async (req, res) => {
    const { name, prenom, email, password } = req.body
    console.log(req.body)
    const hashedPassword = await bcrypt.hash(password, 10)
    const sql = 'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role) VALUES (?, ?, ?, ?, ?)'
    // Le rôle est toujours "utilisateur" : on ne fait jamais confiance au rôle envoyé par le client
    db.query(sql, [name, prenom, email, hashedPassword, 'utilisateur'], (err, result) => {
        if (err) {
            console.error(err)
            res.status(500).send('Problème SQL')
        }
        else res.send('Utilisateur enregistré')
    })
})
.get('/pass/:pass', async (req, res)=> {
    //For Test Only
    const hashedPassword = await bcrypt.hash(req.params.pass, 10)
    res.send(hashedPassword)
})

.put('/:id', authenticateToken, (req, res) => {
    // On ne peut modifier que son propre compte
    if (req.user.id !== Number(req.params.id)) {
        return res.status(403).send('Accès interdit')
    }
    // Le rôle n'est pas modifiable ici
    const { nom, prenom, email } = req.body
    const sql = 'UPDATE utilisateurs SET nom = ?, prenom = ?, email = ? WHERE id = ?'
    db.query(sql, [nom, prenom, email, req.params.id], (err) => {
        if (err) return res.status(500).send('Erreur serveur')
        res.send('Utilisateur mis à jour')
    })
})

.post('/login', (req, res) => {
    const { email, password } = req.body;
    const sql = 'SELECT * FROM utilisateurs WHERE email = ?'
    db.query(sql, [email], async (err, results) => {
        if (err) return res.status(500).send('Erreur serveur')
        if (results.length === 0) {
            return res.status(400).send('Utilisateur non trouvé')
        }
        const user = results[0]
        const isMatch = await bcrypt.compare(password, user.mot_de_passe)
        if (!isMatch) {
            return res.status(400).send('Mot de passe incorrect')
        }

        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '2h' })
        res.cookie('token', token, {
            httpOnly: true,
            secure: false, // Utiliser 'true' si HTTPS
            sameSite: 'lax'
        })
        res.json({ token })
    })
})

.get('/user-role', authenticateToken, (req, res) => {
    res.json({ role: req.user.role });
})
.get('/:id', authenticateToken, (req, res) => {
    // On ne peut consulter que son propre profil (sauf admin)
    if (req.user.id !== Number(req.params.id) && req.user.role !== 'admin') {
        return res.status(403).send('Accès interdit')
    }
    const sql = 'SELECT id, nom, prenom, email, date_inscription, role FROM utilisateurs WHERE id = ?'
    db.query(sql, [req.params.id], (err, result) => {
        if (err) return res.status(500).send('Erreur serveur')
        res.json(result)
    })
})

module.exports = router