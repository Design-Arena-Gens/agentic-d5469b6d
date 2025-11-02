'use client'

import { useState, FormEvent } from 'react'

interface RUCData {
  ruc: string
  razonSocial: string
  estado: string
  condicion: string
  direccion: string
  departamento: string
  provincia: string
  distrito: string
  tipoContribuyente: string
}

export default function Home() {
  const [ruc, setRuc] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<RUCData | null>(null)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    if (!ruc || ruc.length !== 11) {
      setError('Por favor ingrese un RUC válido de 11 dígitos')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await fetch('/api/consulta-ruc', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ruc }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Error al consultar RUC')
      }

      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al consultar RUC')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container">
      <div className="card">
        <div className="header">
          <h1>🇵🇪 Consulta RUC SUNAT</h1>
          <p>Consulta la información de cualquier empresa registrada en Perú</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="ruc">RUC (Registro Único de Contribuyentes)</label>
            <input
              type="text"
              id="ruc"
              value={ruc}
              onChange={(e) => setRuc(e.target.value.replace(/\D/g, '').slice(0, 11))}
              placeholder="Ingrese 11 dígitos"
              maxLength={11}
              disabled={loading}
            />
          </div>

          <button type="submit" className="btn" disabled={loading}>
            {loading ? 'Consultando...' : 'Consultar RUC'}
          </button>
        </form>

        {loading && (
          <div className="loading">
            <span className="spinner"></span>
            Consultando información en SUNAT...
          </div>
        )}

        {error && (
          <div className="error">
            {error}
          </div>
        )}

        {result && (
          <div className="result">
            <h3>✅ Información del Contribuyente</h3>

            <div className="result-item">
              <div className="result-label">RUC</div>
              <div className="result-value">{result.ruc}</div>
            </div>

            <div className="result-item">
              <div className="result-label">Razón Social / Nombre</div>
              <div className="result-value">{result.razonSocial}</div>
            </div>

            <div className="result-item">
              <div className="result-label">Tipo de Contribuyente</div>
              <div className="result-value">{result.tipoContribuyente}</div>
            </div>

            <div className="result-item">
              <div className="result-label">Estado</div>
              <div className="result-value">
                <span className={result.estado.includes('ACTIVO') ? 'status-badge status-active' : 'status-badge status-inactive'}>
                  {result.estado}
                </span>
              </div>
            </div>

            <div className="result-item">
              <div className="result-label">Condición</div>
              <div className="result-value">
                <span className={result.condicion.includes('HABIDO') ? 'status-badge status-active' : 'status-badge status-inactive'}>
                  {result.condicion}
                </span>
              </div>
            </div>

            <div className="result-item">
              <div className="result-label">Dirección Fiscal</div>
              <div className="result-value">{result.direccion}</div>
            </div>

            <div className="result-item">
              <div className="result-label">Ubicación</div>
              <div className="result-value">
                {result.departamento} / {result.provincia} / {result.distrito}
              </div>
            </div>
          </div>
        )}

        <div className="footer">
          Datos obtenidos de <a href="https://e-consultaruc.sunat.gob.pe" target="_blank" rel="noopener noreferrer">SUNAT</a>
        </div>
      </div>
    </div>
  )
}
