/**
 * Service pour interagir avec l'API TheMealDB (version gratuite, sans clé).
 * Docs : https://www.themealdb.com/api.php
 */

const BASE_URL = 'https://www.themealdb.com/api/json/v1/1'

// Normalisation : minuscules + trim, pour comparaison exacte ingrédient-à-ingrédient.
// On compare "bread" === "bread", jamais "bread" ⊂ "breadcrumbs".
const normalize = (s) => s.toLowerCase().trim()

/**
 * Récupère la liste brute des repas contenant un ingrédient donné.
 * Retourne un tableau de { idMeal, strMeal, strMealThumb } ou [] si rien trouvé.
 */
async function fetchMealsByIngredient(ingredient) {
  const url = `${BASE_URL}/filter.php?i=${encodeURIComponent(ingredient.trim())}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Erreur réseau pour "${ingredient}" (${res.status})`)
  const data = await res.json()
  return data.meals ?? []
}

/**
 * Récupère le détail complet d'un repas par son ID.
 * Retourne l'objet repas ou null.
 */
export async function fetchMealById(id) {
  const url = `${BASE_URL}/lookup.php?i=${id}`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Erreur réseau pour le repas #${id} (${res.status})`)
  const data = await res.json()
  return data.meals ? data.meals[0] : null
}

/**
 * Cœur de la logique de matching en deux passes :
 *
 * Passe 1 – filter.php par ingrédient (en parallèle) → candidats bruts.
 *   TheMealDB peut faire un matching partiel côté serveur (ex. "bread" ramène
 *   des recettes contenant "breadcrumbs"). On accepte ces candidats sans les
 *   compter encore.
 *
 * Passe 2 – lookup.php par recette candidate → vérification exacte.
 *   On compare chaque ingrédient utilisateur normalisé contre la liste réelle
 *   d'ingrédients de la recette (normalisée). Seul un match exact compte.
 *
 * @param {string[]} ingredients - Ingrédients saisis par l'utilisateur
 * @returns {Promise<Array>} Recettes avec matchCount et matchedIngredients exacts
 */
export async function findRecipesByIngredients(ingredients) {
  if (ingredients.length === 0) return []

  // Passe 1 : candidats via filter.php, un appel par ingrédient en parallèle
  const results = await Promise.all(
    ingredients.map((ing) => fetchMealsByIngredient(ing))
  )

  // Fusionner les IDs uniques ; trier par fréquence d'apparition pour prioriser
  // les recettes déjà probables et limiter les appels de détail.
  const candidateMap = {}
  results.forEach((meals) => {
    meals.forEach((meal) => {
      if (!candidateMap[meal.idMeal]) {
        candidateMap[meal.idMeal] = { ...meal, initialCount: 0 }
      }
      candidateMap[meal.idMeal].initialCount++
    })
  })

  const sortedIds = Object.values(candidateMap)
    .sort((a, b) => b.initialCount - a.initialCount)
    .slice(0, 100) // plafond pour éviter une avalanche d'appels API
    .map((m) => m.idMeal)

  // Passe 2 : détails complets en parallèle
  const details = await Promise.all(sortedIds.map(fetchMealById))

  // Matching exact : ingrédient utilisateur normalisé === ingrédient recette normalisé
  const enriched = []
  for (const meal of details) {
    if (!meal) continue
    const recipeIngredients = extractIngredients(meal).map((i) => normalize(i.name))
    // Array.prototype.includes → comparaison élément par élément, pas de substring
    const matched = ingredients.filter((ing) =>
      recipeIngredients.includes(normalize(ing))
    )
    if (matched.length > 0) {
      enriched.push({
        idMeal: meal.idMeal,
        strMeal: meal.strMeal,
        strMealThumb: meal.strMealThumb,
        matchCount: matched.length,
        matchedIngredients: matched,
      })
    }
  }

  return enriched.sort((a, b) => b.matchCount - a.matchCount)
}

/**
 * Extrait la liste des ingrédients + mesures depuis l'objet détail d'un repas.
 * TheMealDB stocke les ingrédients dans strIngredient1…strIngredient20.
 */
export function extractIngredients(meal) {
  const list = []
  for (let i = 1; i <= 20; i++) {
    const name = meal[`strIngredient${i}`]
    const measure = meal[`strMeasure${i}`]
    if (name && name.trim()) {
      list.push({ name: name.trim(), measure: measure?.trim() || '' })
    }
  }
  return list
}
