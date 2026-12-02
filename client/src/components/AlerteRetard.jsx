import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
const base = import.meta.env.VITE_BASE_URL || '/'

// Bandeau affiché sur toutes les pages si l'utilisateur connecté a un emprunt en retard
const AlerteRetard = () => {
    const [nbRetards, setNbRetards] = useState(0)

    useEffect(() => {
        const chargerRetards = () => {
            fetch(base + 'api/emprunts/me', { credentials: 'include' })
                .then(response => response.ok ? response.json() : [])
                .then(emprunts => setNbRetards(emprunts.filter(e => e.en_retard).length))
                .catch(() => setNbRetards(0))
        }
        chargerRetards()
        // Se recharge quand un livre est rendu (signal envoyé par la page "Mes emprunts")
        window.addEventListener('emprunts-modifies', chargerRetards)
        return () => window.removeEventListener('emprunts-modifies', chargerRetards)
    }, [])

    if (nbRetards === 0) return null

    return (
        <div className="alerte-retard">
            ⚠️ Vous avez {nbRetards} emprunt(s) en retard. Merci de rendre vos livres.{' '}
            <Link to="/emprunts">Voir mes emprunts</Link>
        </div>
    )
}

export default AlerteRetard
