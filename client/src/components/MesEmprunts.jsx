import React, { useState, useEffect } from 'react'
const base = import.meta.env.VITE_BASE_URL || '/'

const MesEmprunts = () => {
    const [emprunts, setEmprunts] = useState([])
    const [message, setMessage] = useState('')

    const chargerEmprunts = () => {
        fetch(base + 'api/emprunts/me', { credentials: 'include' })
            .then(response => {
                if (response.ok) return response.json()
                throw new Error('Vous devez être connecté pour voir vos emprunts.')
            })
            .then(data => setEmprunts(data))
            .catch(error => setMessage(error.message))
    }

    useEffect(() => {
        chargerEmprunts()
    }, [])

    const handleRendre = async (idEmprunt) => {
        const response = await fetch(`${base}api/emprunts/${idEmprunt}/retour`, {
            method: 'PUT',
            credentials: 'include'
        })
        const data = await response.json()
        setMessage(data.message)
        chargerEmprunts() // rafraîchit la liste
        window.dispatchEvent(new Event('emprunts-modifies')) // rafraîchit le bandeau de retard
    }

    return (
        <div className="container">
            <h2>Mes emprunts</h2>
            {message && <p>{message}</p>}
            {emprunts.length > 0 ? (
                <table>
                    <thead>
                        <tr>
                            <th>Livre</th>
                            <th>Emprunté le</th>
                            <th>Retour prévu le</th>
                            <th>Statut</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {emprunts.map(emprunt => (
                            <tr key={emprunt.id_emprunt}>
                                <td>{emprunt.titre}</td>
                                <td>{emprunt.date_emprunt}</td>
                                <td>{emprunt.date_retour_prevue}</td>
                                <td>
                                    {emprunt.date_retour_effective
                                        ? `Rendu le ${emprunt.date_retour_effective}`
                                        : emprunt.en_retard ? <strong className="retard">En retard</strong> : 'En cours'}
                                </td>
                                <td>
                                    {!emprunt.date_retour_effective && (
                                        <button onClick={() => handleRendre(emprunt.id_emprunt)}>Rendre</button>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            ) : (
                <p>Aucun emprunt pour le moment.</p>
            )}
        </div>
    )
}

export default MesEmprunts
