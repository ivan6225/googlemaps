# Narastudio Prospector

Herramienta de generación de prospectos para agencias de diseño web. Busca negocios locales en Google Maps, identifica los que no tienen sitio web, y genera pitches personalizados con IA.

## Requisitos

- Node.js 18+
- Cuenta de [Apify](https://apify.com) con acceso al actor `compass/crawler-google-places`
- API key de [Anthropic](https://console.anthropic.com)

## Configuración

1. Clona el repositorio e instala dependencias:

```bash
npm install
```

2. Crea un archivo `.env` en la raíz del proyecto:

```
APIFY_API_TOKEN=tu_token_de_apify
ANTHROPIC_API_KEY=tu_api_key_de_anthropic
```

3. Inicia el servidor:

```bash
npm start
```

4. Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## Uso

1. Ingresa una categoría de negocio (ej. "restaurante", "salón de belleza") y una ciudad
2. Haz clic en **Buscar** — la app rastreará Google Maps vía Apify
3. Los resultados se clasifican automáticamente por presencia web:
   - 🟢 **Sin sitio web** — mejor prospecto
   - 🔵 **Solo Facebook**
   - 🟣 **Solo Instagram**
   - 🟠 **Directorio** (Yelp, TripAdvisor)
   - ⚪ **Tiene sitio web** — ocultos por defecto
4. Usa **Calificar con IA** para obtener un puntaje y mensaje personalizado
5. Exporta los prospectos filtrados a CSV

## Stack

- **Backend:** Node.js + Express
- **Frontend:** HTML + vanilla JS/CSS
- **APIs:** Apify (Google Maps scraping), Anthropic Claude (AI scoring)
