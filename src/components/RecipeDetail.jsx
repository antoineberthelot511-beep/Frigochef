import { useEffect, useState } from 'react'
import { fetchMealById, extractIngredients } from '../services/mealdb'

/**
 * Panneau de détail d'une recette (modal ou vue plein écran).
 * Charge les données complètes via l'API au montage, puis affiche :
 * - image + titre + tags
 * - liste des ingrédients avec mesures
 * - instructions de préparation
 * - lien vidéo YouTube si disponible
 */
export default function RecipeDetail({ mealId, userIngredients, onClose }) {
  const [meal, setMeal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function loadDetail() {
      setLoading(true)
      setError(null)
      try {
        const data = await fetchMealById(mealId)
        if (!cancelled) setMeal(data)
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadDetail()
    return () => { cancelled = true }
  }, [mealId])

  // Fermeture sur Escape
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    /* Overlay sombre derrière le panneau */
    <div
      className="detail-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label="Détail de la recette"
    >
      <div className="detail-panel">
        {/* Bouton fermer */}
        <button className="detail-close" onClick={onClose} aria-label="Fermer">
          ×
        </button>

        {loading && (
          <div className="status-box" role="status">
            <div className="spinner" aria-hidden="true" />
            <p>Chargement de la recette…</p>
          </div>
        )}

        {error && (
          <div className="status-box status-box--error" role="alert">
            <p>Erreur : {error}</p>
          </div>
        )}

        {meal && (
          <>
            {/* En-tête */}
            <div className="detail-header">
              <img src={meal.strMealThumb} alt={meal.strMeal} className="detail-img" />
              <div className="detail-meta">
                <h2>{meal.strMeal}</h2>
                {meal.strCategory && <span className="tag">{meal.strCategory}</span>}
                {meal.strArea && <span className="tag">{meal.strArea}</span>}
              </div>
            </div>

            {/* Ingrédients */}
            <section className="detail-section">
              <h3>Ingrédients</h3>
              <ul className="detail-ingredients">
                {extractIngredients(meal).map(({ name, measure }) => {
                  // On met en évidence les ingrédients que l'utilisateur possède
                  const owned = userIngredients.some(
                    (u) => u.toLowerCase() === name.toLowerCase()
                  )
                  return (
                    <li key={name} className={owned ? 'ingredient--owned' : ''}>
                      {owned && <span className="checkmark" aria-label="Vous avez cet ingrédient">✓</span>}
                      <strong>{measure}</strong> {name}
                    </li>
                  )
                })}
              </ul>
            </section>

            {/* Instructions */}
            <section className="detail-section">
              <h3>Instructions</h3>
              <div className="detail-instructions">
                {meal.strInstructions
                  .split(/\r?\n/)
                  .filter((line) => line.trim())
                  .map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
              </div>
            </section>

            {/* Lien vidéo YouTube */}
            {meal.strYoutube && (
              <section className="detail-section">
                <a
                  href={meal.strYoutube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="youtube-link"
                >
                  Voir la vidéo sur YouTube
                </a>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}
