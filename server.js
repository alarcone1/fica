/**
 * Fika Puzzle — Servidor con Proxy para Gemini API
 * 
 * Este servidor hace dos cosas:
 * 1. Sirve los archivos estáticos (HTML, CSS, JS)
 * 2. Actúa como proxy para la API de Gemini, manteniendo
 *    la API key segura en el servidor (vía .env)
 * 
 * Uso: npm start (o npm run dev)
 */

require('dotenv').config();
const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 8080;

// Verificar que la API key existe
if (!process.env.GEMINI_API_KEY) {
    console.warn('\n⚠️  GEMINI_API_KEY no encontrada en .env');
    console.warn('   La generación de imágenes con IA no funcionará.');
    console.warn('   Obtén tu key en: https://aistudio.google.com/apikey\n');
}

// Middleware para parsear JSON (necesario para el proxy)
app.use(express.json({ limit: '50mb' }));

// Servir archivos estáticos desde la raíz del proyecto
app.use(express.static(path.join(__dirname)));

/**
 * Endpoint proxy para Gemini API.
 * El frontend llama aquí en vez de directamente a Google.
 * La API key se inyecta server-side desde el .env.
 */
app.post('/api/gemini/generate', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        return res.status(500).json({
            error: { message: 'API Key no configurada en el servidor. Revisa tu archivo .env' }
        });
    }

    // Modelo configurable vía .env
    // Opciones: gemini-2.5-flash-image (~500/día), gemini-3-pro-image-preview (~10-50/día, 4K)
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash-image';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    try {
        // Reenviar la petición del frontend a Gemini
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(req.body)
        });

        const data = await response.json();

        if (!response.ok) {
            // Traducir errores comunes al español
            const msg = data?.error?.message || '';
            let mensajeEs = msg;
            if (msg.includes('quota') || msg.includes('Quota')) {
                mensajeEs = 'Cuota de la API agotada. Espera unos minutos o revisa tu plan en Google AI Studio.';
            } else if (msg.includes('not found') || msg.includes('404')) {
                mensajeEs = `Modelo "${model}" no encontrado. Verifica GEMINI_MODEL en tu .env.`;
            } else if (msg.includes('API key')) {
                mensajeEs = 'API Key inválida. Verifica GEMINI_API_KEY en tu archivo .env.';
            }
            return res.status(response.status).json({
                error: { message: mensajeEs }
            });
        }

        res.json(data);

    } catch (error) {
        console.error('❌ Error en proxy Gemini:', error.message);
        res.status(502).json({
            error: { message: `Error de conexión con Gemini API: ${error.message}` }
        });
    }
});

/**
 * Endpoint proxy para Pollinations.ai (fallback gratuito).
 * Genera imágenes sin API key ni límites estrictos.
 * El frontend llama aquí cuando Gemini falla por cuota.
 */
app.post('/api/pollinations/generate', async (req, res) => {
    const { prompt, width = 576, height = 1024 } = req.body;

    if (!prompt) {
        return res.status(400).json({
            error: { message: 'Falta el prompt para generar la imagen.' }
        });
    }

    // Construir URL de Pollinations (API pública, sin key)
    const encodedPrompt = encodeURIComponent(prompt);
    const pollinationsUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&nologo=true`;

    try {
        console.log(`🌸 Pollinations: generando imagen...`);

        // Descargar la imagen generada
        const response = await fetch(pollinationsUrl);

        if (!response.ok) {
            throw new Error(`Pollinations respondió con HTTP ${response.status}`);
        }

        // Convertir la imagen a base64 para enviarla al frontend
        const arrayBuffer = await response.arrayBuffer();
        const base64 = Buffer.from(arrayBuffer).toString('base64');
        const mimeType = response.headers.get('content-type') || 'image/jpeg';

        console.log(`🌸 Pollinations: imagen generada (${Math.round(base64.length / 1024)} KB)`);

        // Responder en el mismo formato que espera el frontend
        res.json({
            source: 'pollinations',
            candidates: [{
                content: {
                    parts: [{
                        inlineData: {
                            data: base64,
                            mimeType: mimeType
                        }
                    }]
                }
            }]
        });

    } catch (error) {
        console.error('❌ Error en Pollinations:', error.message);
        res.status(502).json({
            error: { message: `Error al generar con Pollinations: ${error.message}` }
        });
    }
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log(`\n🧩 Fika Puzzle ejecutándose en http://localhost:${PORT}`);
    console.log(`🤖 Proxy Gemini activo en /api/gemini/generate`);
    console.log(`📁 Modelo: ${process.env.GEMINI_MODEL || 'gemini-2.5-flash-image'}`);
    console.log(`🔑 API Key: ${process.env.GEMINI_API_KEY ? '✅ configurada' : '❌ NO configurada'}\n`);
});
