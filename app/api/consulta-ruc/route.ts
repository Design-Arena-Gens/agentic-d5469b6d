import { NextRequest, NextResponse } from 'next/server'
import * as cheerio from 'cheerio'

export async function POST(request: NextRequest) {
  try {
    const { ruc } = await request.json()

    if (!ruc || !/^\d{11}$/.test(ruc)) {
      return NextResponse.json(
        { error: 'RUC debe tener 11 dígitos' },
        { status: 400 }
      )
    }

    // Fetch data from SUNAT
    const response = await fetch('https://e-consultaruc.sunat.gob.pe/cl-ti-itmrconsruc/jcrS00Alias', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      body: new URLSearchParams({
        accion: 'consPorRuc',
        nroRuc: ruc,
      }),
    })

    if (!response.ok) {
      throw new Error('Error al consultar SUNAT')
    }

    const html = await response.text()
    const $ = cheerio.load(html)

    // Extract data from the response
    const extractText = (selector: string): string => {
      return $(selector).text().trim().replace(/\s+/g, ' ')
    }

    // Check if RUC was found
    if (html.includes('No existe') || html.includes('no se encuentra')) {
      return NextResponse.json(
        { error: 'RUC no encontrado en SUNAT' },
        { status: 404 }
      )
    }

    // Parse the table data
    const rows = $('table.form-table tr')
    const data: Record<string, string> = {}

    rows.each((_, row) => {
      const cells = $(row).find('td')
      if (cells.length >= 2) {
        const label = $(cells[0]).text().trim().replace(':', '')
        const value = $(cells[1]).text().trim()
        if (label && value) {
          data[label] = value
        }
      }
    })

    // Map to structured response
    const result = {
      ruc: ruc,
      razonSocial: data['Nombre o Razón Social'] ||
                   data['Razón Social'] ||
                   data['Nombre'] ||
                   'No disponible',
      estado: data['Estado del Contribuyente'] ||
              data['Estado'] ||
              'No disponible',
      condicion: data['Condición del Contribuyente'] ||
                 data['Condición'] ||
                 'No disponible',
      direccion: data['Dirección del Domicilio Fiscal'] ||
                 data['Dirección'] ||
                 'No disponible',
      departamento: data['Departamento'] || 'No disponible',
      provincia: data['Provincia'] || 'No disponible',
      distrito: data['Distrito'] || 'No disponible',
      tipoContribuyente: data['Tipo Contribuyente'] ||
                         data['Tipo'] ||
                         'No disponible',
    }

    // Validate we got some data
    if (result.razonSocial === 'No disponible' &&
        result.estado === 'No disponible') {
      // Try alternative parsing
      const pageText = $('body').text()

      if (pageText.includes('RUC')) {
        // Extract from page text as fallback
        const lines = pageText.split('\n').map(l => l.trim()).filter(Boolean)

        for (let i = 0; i < lines.length; i++) {
          if (lines[i].includes('Razón Social') && lines[i + 1]) {
            result.razonSocial = lines[i + 1]
          }
          if (lines[i].includes('Estado') && lines[i + 1]) {
            result.estado = lines[i + 1]
          }
          if (lines[i].includes('Condición') && lines[i + 1]) {
            result.condicion = lines[i + 1]
          }
          if (lines[i].includes('Dirección') && lines[i + 1]) {
            result.direccion = lines[i + 1]
          }
        }
      }
    }

    return NextResponse.json(result)

  } catch (error) {
    console.error('Error consultando RUC:', error)
    return NextResponse.json(
      { error: 'Error al procesar la consulta. Intente nuevamente.' },
      { status: 500 }
    )
  }
}
