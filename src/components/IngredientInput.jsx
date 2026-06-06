import { useState } from 'react'
import { TRANSLATIONS } from '../data/translations'

/**
 * Champ de saisie pour ajouter un ingrédient au frigo.
 * Valide que l'ingrédient FR existe dans le dictionnaire,
 * puis transmet { fr, en } au parent.
 */
export default function IngredientInput({ onAdd, existingIngredients }) {
  const [value, setValue] = useState('')
  const [warning, setWarning] = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const trimmed = value.trim()

    if (!trimmed) {
      setWarning('Tape un ingrédient.')
      return
    }

    const normalized = trimmed.toLowerCase()
    const englishName = TRANSLATIONS[normalized]

    if (!englishName) {
      setWarning(`"${trimmed}" n'est pas reconnu. Essaie un autre mot (ex : poulet, tomate, riz…)`)
      return
    }

    const alreadyExists = existingIngredients.some(
      (ing) => ing.fr.toLowerCase() === normalized
    )
    if (alreadyExists) {
      setWarning(`"${trimmed}" est déjà dans votre frigo.`)
      return
    }

    onAdd({ fr: trimmed, en: englishName })
    setValue('')
    setWarning('')
  }

  return (
    <form className="ingredient-input" onSubmit={handleSubmit} aria-label="Ajouter un ingrédient">
      <input
        type="text"
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          if (warning) setWarning('')
        }}
        placeholder="Ex : poulet, tomate, riz…"
        aria-label="Nom de l'ingrédient en français"
        autoComplete="off"
      />
      <button type="submit">Ajouter</button>
      {warning && <p className="warning" role="alert">{warning}</p>}
    </form>
  )
}
