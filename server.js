require('dotenv').config();
const express = require('express');
const axios = require('axios');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const APIFY_TOKEN = process.env.APIFY_API_TOKEN;
const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;

if (!APIFY_TOKEN) console.warn('[WARN] APIFY_API_TOKEN not set in .env');
if (!ANTHROPIC_KEY) console.warn('[WARN] ANTHROPIC_API_KEY not set in .env');

// Start Apify Google Places run
app.post('/api/search', async (req, res) => {
  const { category, city, maxResults } = req.body;
  try {
    const response = await axios.post(
      `https://api.apify.com/v2/acts/compass~crawler-google-places/runs?token=${APIFY_TOKEN}`,
      {
        searchStringsArray: [category],
        locationQuery: city,
        maxCrawledPlacesPerSearch: parseInt(maxResults, 10),
        skipClosedPlaces: true,
        language: 'es',
        countryCode: 'mx'
      },
      { headers: { 'Content-Type': 'application/json' } }
    );

    const run = response.data.data;
    res.json({ runId: run.id, datasetId: run.defaultDatasetId });
  } catch (err) {
    const msg = err.response?.data?.error?.message || err.message;
    console.error('[Apify start error]', msg);
    res.status(500).json({ error: msg });
  }
});

// Poll run status
app.get('/api/run/:runId', async (req, res) => {
  try {
    const response = await axios.get(
      `https://api.apify.com/v2/actor-runs/${req.params.runId}?token=${APIFY_TOKEN}`
    );
    const run = response.data.data;
    res.json({
      status: run.status,
      datasetId: run.defaultDatasetId,
      itemCount: run.stats?.itemCount || 0
    });
  } catch (err) {
    const msg = err.response?.data?.error?.message || err.message;
    console.error('[Apify poll error]', msg);
    res.status(500).json({ error: msg });
  }
});

// Fetch dataset results
app.get('/api/results/:datasetId', async (req, res) => {
  try {
    const response = await axios.get(
      `https://api.apify.com/v2/datasets/${req.params.datasetId}/items?token=${APIFY_TOKEN}&limit=500&clean=true`
    );
    res.json(response.data);
  } catch (err) {
    const msg = err.response?.data?.error?.message || err.message;
    console.error('[Apify results error]', msg);
    res.status(500).json({ error: msg });
  }
});

// AI scoring via Anthropic
app.post('/api/score', async (req, res) => {
  const { business } = req.body;

  const prompt = `Eres un asesor de ventas para Narastudio, una agencia de diseño web profesional ubicada en Xalapa, Veracruz, México. Nos especializamos en sitios web modernos, económicos y efectivos para negocios locales.

Analiza este negocio local y evalúa qué tan buen prospecto es para ofrecerle nuestros servicios de diseño web:

- Nombre: ${business.name}
- Categoría: ${business.category || 'No especificada'}
- Dirección: ${business.address || 'No disponible'}
- Teléfono: ${business.phone || 'No disponible'}
- Calificación Google: ${business.rating ? `${business.rating}/5` : 'Sin calificación'} (${business.reviews || 0} reseñas)
- Presencia web actual: ${business.websiteStatus}

Factores a considerar: negocios sin sitio web o solo con redes sociales son los mejores prospectos. Más reseñas indica mayor actividad comercial. Categorías de servicios (eventos, restaurantes, salones, clínicas, etc.) tienen alta demanda de web.

Responde ÚNICAMENTE con JSON válido, sin markdown, sin texto adicional:
{
  "score": <número entero del 1 al 10>,
  "reason": "<razón concisa en 1-2 oraciones en español>",
  "pitch": "<mensaje de WhatsApp personalizado en español, máximo 120 palabras, que mencione el nombre del negocio por su nombre, haga referencia a su situación web actual, explique brevemente el valor de tener un sitio profesional y termine con una propuesta de llamada o reunión con Narastudio>"
}`;

  try {
    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        messages: [{ role: 'user', content: prompt }]
      },
      {
        headers: {
          'x-api-key': ANTHROPIC_KEY,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json'
        }
      }
    );

    const text = response.data.content[0].text.trim();
    // Strip any accidental markdown fences
    const cleaned = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '').trim();
    const result = JSON.parse(cleaned);
    res.json(result);
  } catch (err) {
    const msg = err.response?.data?.error?.message || err.message;
    console.error('[Anthropic error]', msg);
    res.status(500).json({ error: msg });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`\n🌿 Narastudio Prospector corriendo en http://localhost:${PORT}\n`);
});
