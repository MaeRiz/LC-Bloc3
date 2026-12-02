const express = require('express')
const router = express.Router()
const bcrypt = require('bcrypt')
const jwt = require('jsonwebtoken')
const db = require('./../services/database')
const { JWT_SECRET, authenticateToken, isAdmin } = require('./../services/auth')
const rateLimit = require('express-rate-limit')

// Anti force brute : 5 échecs de connexion max par IP toutes les 15 minutes
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    skipSuccessfulRequests: true, // seules les tentatives échouées sont comptées
    message: { message: 'Trop de tentatives de connexion. Réessayez dans 15 minutes.' }
})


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

    // Validation : on ne fait jamais confiance aux données envoyées par le client
    // (sans ça, une inscription sans mot de passe faisait planter tout le serveur)
    const isText = (valeur) => typeof valeur === 'string' && valeur.trim() !== ''
    if (!isText(name) || !isText(prenom) || !isText(email) || !isText(password)) {
        return res.status(400).json({ message: 'Tous les champs sont obligatoires' })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({ message: 'Email invalide' })
    }
    if (password.length < 8) {
        return res.status(400).json({ message: 'Le mot de passe doit contenir au moins 8 caractères' })
    }

    const hashedPassword = await bcrypt.hash(password, 10)
    const sql = 'INSERT INTO utilisateurs (nom, prenom, email, mot_de_passe, role) VALUES (?, ?, ?, ?, ?)'
    // Le rôle est toujours "utilisateur" : on ne fait jamais confiance au rôle envoyé par le client
    db.query(sql, [name, prenom, email, hashedPassword, 'utilisateur'], (err, result) => {
        // Le front attend du JSON : on répond toujours avec { message }
        // L'email existe déjà (contrainte UNIQUE en base)
        if (err && err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Cet email est déjà utilisé' })
        }
        if (err) {
            console.error(err)
            return res.status(500).json({ message: "Erreur lors de l'inscription" })
        }
        res.status(201).json({ message: 'Utilisateur enregistré' })
    })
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

.post('/login', loginLimiter, (req, res) => {
    const { email, password } = req.body;
    const sql = 'SELECT * FROM utilisateurs WHERE email = ?'
    db.query(sql, [email], async (err, results) => {
        if (err) return res.status(500).json({ message: 'Erreur serveur' })
        // Même message que l'email existe ou non : on ne révèle pas quels comptes existent
        if (results.length === 0) {
            return res.status(401).json({ message: 'Email ou mot de passe incorrect' })
        }
        const user = results[0]
        const isMatch = await bcrypt.compare(password, user.mot_de_passe)
        if (!isMatch) {
            return res.status(401).json({ message: 'Email ou mot de passe incorrect' })
        }

        const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '2h' })
        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // cookie envoyé uniquement en HTTPS en production
            sameSite: 'lax'
        })
        // Le token reste uniquement dans le cookie httpOnly (inaccessible au JavaScript)
        res.json({ message: 'Connexion réussie' })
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