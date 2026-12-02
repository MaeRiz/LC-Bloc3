import React, { useState, useEffect } from 'react'
const base = import.meta.env.VITE_BASE_URL || '/'

// Affiche les informations de l'utilisateur connecté (lecture seule)
const Profil = () => {
    const [profil, setProfil] = useState(null)
    const [message, setMessage] = useState('')

    useEffect(() => {
        // 1. On récupère l'id de l'utilisateur connecté (contenu dans le token)
        fetch(base + 'api/session', { credentials: 'include' })
            .then(response => {
                if (response.ok) return response.json()
                throw new Error('Vous devez être connecté pour voir votre profil.')
            })
            // 2. On récupère ses informations
            .then(data => fetch(`${base}api/users/${data.user.id}`, { credentials: 'include' }))
            .then(response => response.json())
            .then(data => setProfil(data[0]))
            .catch(error => setMessage(error.message))
    }, [])

    if (message) return <div className="container"><p>{message}</p></div>
    if (!profil) return <div className="container"><p>Chargement...</p></div>

    return (
        <div className="container">
            <h2>Mon profil</h2>
            <p>Nom : {profil.nom}</p>
            <p>Prénom : {profil.prenom}</p>
            <p>Email : {profil.email}</p>
            <p>Inscrit le : {profil.date_inscription}</p>
            <p>Rôle : {profil.role}</p>
        </div>
    )
}

export default Profil
