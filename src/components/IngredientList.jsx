/**
 * Affiche la liste des ingrédients du frigo.
 * Chaque entrée est un objet { fr, en } ; on affiche toujours le nom français.
 */
export default function IngredientList({ ingredients, onRemove }) {
  if (ingredients.length === 0) {
    return (
      <p className="empty-fridge">
        Votre frigo est vide. Ajoutez des ingrédients ci-dessus.
      </p>
    )
  }

  return (
    <ul className="ingredient-list" aria-label="Ingrédients dans le frigo">
      {ingredients.map((ing) => (
        <li key={ing.fr} className="ingredient-tag">
          <span>{ing.fr}</span>
          <button
            onClick={() => onRemove(ing.fr)}
            aria-label={`Supprimer ${ing.fr}`}
            title="Retirer du frigo"
          >
            ×
          </button>
        </li>
      ))}
    </ul>
  )
}
