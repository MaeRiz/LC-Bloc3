import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
const base = import.meta.env.VITE_BASE_URL || '/'

// Renvoie la date dans n jours au format "AAAA-MM-JJ" (format attendu par <input type="date">)
const dansNJours = (n) => {
    const d = new Date()
    d.setDate(d.getDate() + n)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const BookDetails = () => {
    const { bookId } = useParams()
    const navigate = useNavigate()
    const [book, setBook] = useState(null)
    const [userRole, setUserRole] = useState('')
    const [dateRetour, setDateRetour] = useState(dansNJours(30))
    const [message, setMessage] = useState('')

    const chargerLivre = () => {
        fetch(`${base}api/books/${bookId}`, {
            credentials: 'include'
        })
            .then(response => response.json())
            .then(data => setBook(data[0]))
            .catch(error => console.error('Erreur:', error));
    }

    useEffect(() => {
        chargerLivre()

        fetch(base+'api/users/user-role', {
            credentials: 'include'
        })
            .then(response => response.json())
            .then(data => setUserRole(data.role))
            .catch(error => setUserRole('Guest'));
    }, [bookId]);

    const handleBack = () => {
        navigate('/books');
    };

    const handleEdit = () => {
        navigate(`/edit_book/${bookId}`);
    };

    const handleDelete = () => {
        console.log('Supprimer le livre:', bookId);
    };

    const handleEmprunter = async () => {
        setMessage('')
        const response = await fetch(base + 'api/emprunts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id_livre: bookId, date_retour_prevue: dateRetour }),
            credentials: 'include'
        })
        const data = await response.json()
        setMessage(data.message)
        if (response.ok) chargerLivre() // met à jour le statut affiché
    };

    const estConnecte = userRole && userRole !== 'Guest'

    if (!book) {
        return <p>Livre non trouvé</p>;
    }

    return (
        <div className="container">
            <div className="details">
                <h3>{book.titre}</h3>
                <img className="book-image" src={book.photo_url} alt={book.titre} />
                <p>Auteur : {book.auteur}</p>
                <p>Année de publication : {book.date_publication}</p>
                <p>ISBN : {book.isbn}</p>
                <p>URL de l'image : {book.photo_url}</p>
                <p>Statut : {book.statut}</p>
            </div>
            {estConnecte && book.statut === 'disponible' && (
                <div className="emprunt">
                    <label htmlFor="date_retour">Date de retour prévue (30 jours max) : </label>
                    <input
                        type="date"
                        id="date_retour"
                        value={dateRetour}
                        min={dansNJours(1)}
                        max={dansNJours(30)}
                        onChange={(e) => setDateRetour(e.target.value)}
                    />
                    <button onClick={handleEmprunter}>Emprunter</button>
                </div>
            )}
            {message && <p>{message}</p>}
            <div className="back-button">
                <button onClick={handleBack}>Retour à la liste des livres</button>
                {userRole === 'admin' && (
                    <>
                        <button onClick={handleEdit}>Modifier le livre</button>
                        <button onClick={handleDelete}>Supprimer le livre</button>
                    </>
                )}
            </div>
        </div>
    );
};

export default BookDetails