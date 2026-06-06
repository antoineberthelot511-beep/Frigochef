import RecipeCard from './RecipeCard'

/**
 * Grille responsive de cartes de recettes.
 * Gère aussi les états : chargement, erreur, aucun résultat.
 */
export default function RecipeGrid({
  recipes,
  loading,
  error,
  totalIngredients,
  onSelectRecipe,
  minMatch,
  onMinMatchChange,
}) {
  if (loading) {
    return (
      <div className="status-box" role="status" aria-live="polite">
        <div className="spinner" aria-hidden="true" />
        <p>Recherche de recettes en cours…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="status-box status-box--error" role="alert">
        <p>Une erreur est survenue : {error}</p>
        <p>Vérifiez votre connexion et réessayez.</p>
      </div>
    )
  }

  if (recipes === null) {
    // État initial : aucune recherche encore lancée
    return null
  }

  // Recettes respectant le seuil de correspondances
  const filtered = recipes.filter((r) => r.matchCount >= minMatch)

  // Options du sélecteur : 1, 2, 3 (max borné par le nb d'ingrédients de l'utilisateur)
  const maxOption = Math.min(3, Math.max(1, totalIngredients))
  const options = Array.from({ length: maxOption }, (_, i) => i + 1)

  return (
    <section aria-label="Recettes trouvées">
      {/* Barre de filtre : visible dès qu'il y a des résultats bruts */}
      {recipes.length > 0 && (
        <div className="filter-bar">
          <label htmlFor="min-match-select">Correspondances minimum :</label>
          <div className="filter-bar__buttons" role="group" aria-label="Nombre de correspondances minimum">
            {options.map((n) => (
              <button
                key={n}
                className={`filter-btn${minMatch === n ? ' filter-btn--active' : ''}`}
                onClick={() => onMinMatchChange(n)}
                aria-pressed={minMatch === n}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="status-box">
          {recipes.length === 0 ? (
            <>
              <p>Aucune recette trouvée pour ces ingrédients.</p>
              <p>Essayez d'autres ingrédients (en anglais pour TheMealDB).</p>
            </>
          ) : (
            <p>
              Aucune recette avec {minMatch} correspondance{minMatch > 1 ? 's' : ''} ou plus.{' '}
              <button className="link-btn" onClick={() => onMinMatchChange(minMatch - 1)}>
                Afficher avec {minMatch - 1}
              </button>
            </p>
          )}
        </div>
      ) : (
        <>
          <p className="result-count">
            {filtered.length} recette{filtered.length > 1 ? 's' : ''} avec{' '}
            {minMatch} correspondance{minMatch > 1 ? 's' : ''} ou plus,
            triées par correspondance.
          </p>
          <div className="recipe-grid">
            {filtered.map((recipe) => (
              <RecipeCard
                key={recipe.idMeal}
                recipe={recipe}
                totalIngredients={totalIngredients}
                onClick={() => onSelectRecipe(recipe.idMeal)}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
