import { useState, useEffect, useRef } from 'react'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'

const BARCODE_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
]

const SCANNER_CONFIG = {
  fps: 10,
  qrbox: { width: 280, height: 120 },
  formatsToSupport: BARCODE_FORMATS,
}

function isSecureContext() {
  return (
    window.location.protocol === 'https:' ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'
  )
}

export default function BarcodeScanner({ onAdd, existingIngredients }) {
  const [isOpen, setIsOpen] = useState(false)
  // status: null | 'scanning' | 'loading' | 'success' | 'notfound' | 'error' | 'permission' | 'https'
  const [status, setStatus] = useState(null)
  const [message, setMessage] = useState('')

  // Refs pour éviter les problèmes avec le double-montage en StrictMode
  const scannerRef = useRef(null)
  const onScanRef = useRef(null)

  // Callback tenu à jour sans redémarrer le scanner
  onScanRef.current = async (code) => {
    const qr = scannerRef.current
    if (!qr) return
    scannerRef.current = null
    try { await qr.stop() } catch { /* ignore */ }

    setStatus('loading')

    try {
      const res = await fetch(
        `https://world.openfoodfacts.org/api/v0/product/${encodeURIComponent(code)}.json`
      )
      if (!res.ok) throw new Error(`Erreur réseau (${res.status})`)
      const data = await res.json()

      if (data.status !== 1 || !data.product) {
        setStatus('notfound')
        return
      }

      const product = data.product
      const nameFr = (product.product_name_fr || product.product_name || '').trim()
      const nameEn = (product.product_name_en || product.product_name || nameFr).trim()

      if (!nameFr) {
        setStatus('notfound')
        return
      }

      const alreadyExists = existingIngredients.some(
        (ing) => ing.fr.toLowerCase() === nameFr.toLowerCase()
      )
      if (alreadyExists) {
        setStatus('error')
        setMessage(`"${nameFr}" est déjà dans votre frigo.`)
        return
      }

      onAdd({ fr: nameFr, en: nameEn || nameFr })
      setStatus('success')
      setMessage(nameFr)
      // Fermeture automatique après succès
      setTimeout(() => {
        setIsOpen(false)
        setStatus(null)
        setMessage('')
      }, 2000)
    } catch {
      setStatus('error')
      setMessage('Impossible de récupérer les informations du produit.')
    }
  }

  useEffect(() => {
    if (!isOpen || status !== 'scanning') return

    let cancelled = false
    let qr = null

    async function startScanner() {
      // Vider le conteneur pour éviter les conflits en StrictMode
      const el = document.getElementById('barcode-reader')
      if (el) el.innerHTML = ''

      qr = new Html5Qrcode('barcode-reader')

      try {
        await qr.start(
          { facingMode: 'environment' },
          SCANNER_CONFIG,
          (code) => { if (!cancelled) onScanRef.current(code) },
          () => {} // erreurs de frame ignorées
        )
        if (!cancelled) scannerRef.current = qr
      } catch (err) {
        if (cancelled) return
        const msg = String(err)
        if (msg.includes('NotAllowedError') || msg.includes('Permission')) {
          setStatus('permission')
        } else {
          setStatus('error')
          setMessage("Impossible d'accéder à la caméra.")
        }
      }
    }

    startScanner()

    return () => {
      cancelled = true
      if (qr) qr.stop().catch(() => {})
      if (scannerRef.current === qr) scannerRef.current = null
    }
  }, [isOpen, status])

  function open() {
    if (!isSecureContext()) {
      setIsOpen(true)
      setStatus('https')
      return
    }
    setIsOpen(true)
    setStatus('scanning')
  }

  function close() {
    if (scannerRef.current) {
      scannerRef.current.stop().catch(() => {})
      scannerRef.current = null
    }
    setIsOpen(false)
    setStatus(null)
    setMessage('')
  }

  function retry() {
    setMessage('')
    setStatus('scanning')
  }

  return (
    <>
      <button type="button" className="scan-btn" onClick={open}>
        <span aria-hidden="true">📷</span> Scanner un produit
      </button>

      {isOpen && (
        <div
          className="scanner-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Scanner un code-barres"
          onClick={(e) => { if (e.target === e.currentTarget) close() }}
        >
          <div className="scanner-panel">
            <button className="scanner-close" onClick={close} aria-label="Fermer le scanner">
              ×
            </button>
            <h3 className="scanner-title">Scanner un produit</h3>

            {status === 'https' && (
              <p className="scanner-msg scanner-msg--warn">
                Le scan nécessite une connexion sécurisée (HTTPS).
                Testez cette fonctionnalité sur la version déployée du site.
              </p>
            )}

            {status === 'permission' && (
              <>
                <p className="scanner-msg scanner-msg--error">
                  Accès à la caméra refusé. Autorisez l'accès dans les paramètres
                  de votre navigateur, puis réessayez.
                </p>
                <button className="scan-retry-btn" onClick={retry}>Réessayer</button>
              </>
            )}

            {status === 'scanning' && (
              <>
                <p className="scanner-hint">Pointez la caméra vers le code-barres du produit</p>
                <div className="scanner-viewport">
                  <div id="barcode-reader" />
                </div>
              </>
            )}

            {status === 'loading' && (
              <div className="scanner-loading">
                <div className="spinner" />
                <p>Recherche du produit…</p>
              </div>
            )}

            {status === 'success' && (
              <p className="scanner-msg scanner-msg--success">
                ✓ « {message} » ajouté au frigo !
              </p>
            )}

            {status === 'notfound' && (
              <>
                <p className="scanner-msg scanner-msg--error">
                  Produit non trouvé, ajoute-le manuellement.
                </p>
                <button className="scan-retry-btn" onClick={retry}>Scanner à nouveau</button>
              </>
            )}

            {status === 'error' && (
              <>
                <p className="scanner-msg scanner-msg--error">{message}</p>
                <button className="scan-retry-btn" onClick={retry}>Réessayer</button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
