import { useState, useEffect } from 'react'
import IngredientInput from './components/IngredientInput'
import IngredientList from './components/IngredientList'
import BarcodeScanner from './components/BarcodeScanner'
import RecipeGrid from './components/RecipeGrid'
import RecipeDetail from './components/RecipeDetail'
import { findRecipesByIngredients } from './services/mealdb'
import './App.css'

/**
 * Composant racine de FrigoChef.
 *
 * État global (useState uniquement) :
 *  - ingredients    : {fr, en}[] – ingrédients (fr = affiché, en = envoyé à l'API)
 *  - recipes        : array|null – résultats de la recherche (null = pas encore cherché)
 *  - loading        : boolean    – requête en cours
 *  - error          : string|null
 *  - selectedMealId : string|null – ID du repas ouvert en détail
 */
export default function App() {
  // Initialisation paresseuse : lire localStorage une seule fois au montage.
  // Valide que les données sont bien des objets {fr, en} (migration depuis l'ancien format).
  const [ingredients, setIngredients] = useState(() => {
    try {
      const saved = localStorage.getItem('frigochef_ingredients')
      if (!saved) return []
      const parsed = JSON.parse(saved)
      if (!Array.isArray(parsed)) return []
      return parsed.filter(
        (i) => i && typeof i.fr === 'string' && typeof i.en === 'string'
      )
    } catch {
      return []
    }
  })
  const [recipes, setRecipes] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedMealId, setSelectedMealId] = useState(null)
  const [minMatch, setMinMatch] = useState(2)

  // Sauvegarde automatique à chaque modification de la liste
  useEffect(() => {
    localStorage.setItem('frigochef_ingredients', JSON.stringify(ingredients))
  }, [ingredients])

  // --- Gestion du frigo ---

  function addIngredient(name) {
    setIngredients((prev) => [...prev, name])
  }

  function removeIngredient(frName) {
    setIngredients((prev) => prev.filter((ing) => ing.fr !== frName))
  }

  function clearFridge() {
    if (!window.confirm('Vider tout le frigo ? Les ingrédients seront effacés.')) return
    setIngredients([])
    setRecipes(null)
  }

  // --- Recherche de recettes ---

  async function handleSearch() {
    if (ingredients.length === 0) return

    setLoading(true)
    setError(null)
    setRecipes(null)

    try {
      const results = await findRecipesByIngredients(ingredients.map((i) => i.en))
      setRecipes(results)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="app">
      {/* En-tête */}
      <header className="app-header">
        <h1>FrigoChef</h1>
        <p className="app-tagline">Cuisinez avec ce que vous avez déjà</p>
      </header>

      <main className="app-main">
        {/* Section frigo */}
        <section className="fridge-section" aria-label="Mon frigo">
          <h2>Mon frigo</h2>

          <IngredientInput
            onAdd={addIngredient}
            existingIngredients={ingredients}
          />

          <BarcodeScanner
            onAdd={addIngredient}
            existingIngredients={ingredients}
          />

          <IngredientList
            ingredients={ingredients}
            onRemove={removeIngredient}
          />

          {ingredients.length > 0 && (
            <div className="fridge-actions">
              <button
                className="search-btn"
                onClick={handleSearch}
                disabled={loading}
                aria-busy={loading}
              >
                {loading ? 'Recherche…' : 'Trouver des recettes'}
              </button>
              <button className="clear-btn" onClick={clearFridge} disabled={loading}>
                Vider mon frigo
              </button>
            </div>
          )}
        </section>

        {/* Section résultats */}
        <section className="results-section" aria-label="Résultats">
          <RecipeGrid
            recipes={recipes}
            loading={loading}
            error={error}
            totalIngredients={ingredients.length}
            onSelectRecipe={setSelectedMealId}
            minMatch={minMatch}
            onMinMatchChange={setMinMatch}
          />
        </section>
      </main>

      {/* Panneau de détail (portal-like overlay) */}
      {selectedMealId && (
        <RecipeDetail
          mealId={selectedMealId}
          userIngredients={ingredients.map((i) => i.en)}
          onClose={() => setSelectedMealId(null)}
        />
      )}

      <footer className="app-footer">
        <p>
          Recettes fournies par{' '}
          <a href="https://www.themealdb.com" target="_blank" rel="noopener noreferrer">
            TheMealDB
          </a>
        </p>
      </footer>
    </div>
  )
}
