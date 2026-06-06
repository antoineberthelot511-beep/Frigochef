/**
 * Carte d'aperçu d'une recette.
 * Affiche : image, titre, badge de correspondance, et ouvre le détail au clic.
 */
export default function RecipeCard({ recipe, totalIngredients, onClick }) {
  const { strMeal, strMealThumb, matchCount, matchedIngredients } = recipe

  // Couleur du badge selon le taux de correspondance
  const ratio = matchCount / totalIngredients
  const badgeClass =
    ratio === 1 ? 'badge badge--full' : ratio >= 0.5 ? 'badge badge--good' : 'badge badge--low'

  return (
    <article
      className="recipe-card"
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label={`Voir la recette : ${strMeal}`}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
    >
      <div className="recipe-card__image-wrapper">
        <img src={strMealThumb} alt={strMeal} loading="lazy" />
        <span className={badgeClass}>
          {matchCount}/{totalIngredients} ingr.
        </span>
      </div>

      <div className="recipe-card__body">
        <h3 className="recipe-card__title">{strMeal}</h3>
        <p className="recipe-card__matches">
          <strong>{matchCount}</strong> de vos ingrédients utilisés :{' '}
          {matchedIngredients.join(', ')}
        </p>
      </div>
    </article>
  )
}
