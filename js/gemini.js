/**
 * Fika Puzzle — Cliente de Generación de Imágenes
 * 
 * Sistema con fallback automático:
 * 1. Intenta generar con Gemini API (vía proxy)
 * 2. Si Gemini falla por cuota, usa Pollinations.ai como respaldo
 * 
 * Ambos endpoints pasan por el servidor proxy (server.js)
 * para mantener la arquitectura consistente.
 * 
 * Documentación:
 * - Gemini: https://ai.google.dev/gemini-api/docs/image-generation
 * - Pollinations: https://pollinations.ai
 */

class GeminiImageGenerator {
    constructor() {
        // Endpoints del proxy local
        this.geminiEndpoint = '/api/gemini/generate';
        this.pollinationsEndpoint = '/api/pollinations/generate';

        // Rastrear si Gemini tiene cuota agotada para saltar directamente a Pollinations
        this.geminiQuotaExhausted = false;
    }

    /**
     * Genera una imagen a partir de un prompt de texto.
     * Intenta Gemini primero; si falla por cuota, usa Pollinations como fallback.
     * 
     * @param {string} userPrompt - Descripción de la imagen deseada
     * @returns {Promise<{imageData: string, mimeType: string, source: string}>}
     * @throws {Error} Si ambos proveedores fallan
     */
    async generateImage(userPrompt) {
        // Si Gemini ya falló por cuota, ir directo a Pollinations
        if (this.geminiQuotaExhausted) {
            console.log('⚡ Gemini con cuota agotada — usando Pollinations directamente');
            return await this.generateWithPollinations(userPrompt);
        }

        // Intentar primero con Gemini
        try {
            return await this.generateWithGemini(userPrompt);
        } catch (error) {
            // Activar fallback a Pollinations para errores de Gemini
            const msg = error.message || '';
            const esFalloGemini = msg.includes('Cuota') || msg.includes('quota') ||
                msg.includes('429') || msg.includes('API Key') ||
                msg.includes('no configurada') || msg.includes('Error de Gemini') ||
                msg.includes('Error HTTP');

            if (esFalloGemini) {
                console.warn('⚠️ Gemini no disponible — cambiando a Pollinations');
                this.geminiQuotaExhausted = true;

                // Notificar al usuario con toast si está disponible
                if (window.fikaNotify) {
                    window.fikaNotify.warning('Gemini no disponible. Generando con Pollinations.ai...');
                }

                return await this.generateWithPollinations(userPrompt);
            }

            // Si es un error desconocido, re-lanzar
            throw error;
        }
    }

    /**
     * Genera imagen usando Gemini API (vía proxy).
     * Enriquece el prompt para formato vertical 9:16.
     * 
     * @param {string} userPrompt - Descripción de la imagen
     * @returns {Promise<{imageData: string, mimeType: string, source: string}>}
     */
    async generateWithGemini(userPrompt) {
        const enrichedPrompt = `Generate a beautiful image in VERTICAL 9:16 portrait orientation (like a phone wallpaper). ` +
            `The image should be: ${userPrompt}. ` +
            `Make it vibrant, detailed, and suitable as a puzzle image. No text in the image.`;

        const requestBody = {
            contents: [{
                parts: [{
                    text: enrichedPrompt
                }]
            }],
            generationConfig: {
                responseModalities: ['TEXT', 'IMAGE']
            }
        };

        const response = await fetch(this.geminiEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMsg = errorData?.error?.message || `Error HTTP ${response.status}`;
            throw new Error(`Error de Gemini API: ${errorMsg}`);
        }

        const data = await response.json();
        const imagePart = this.extractImageFromResponse(data);

        if (!imagePart) {
            throw new Error('Gemini no generó una imagen. Intenta con un prompt diferente.');
        }

        return {
            imageData: imagePart.inlineData.data,
            mimeType: imagePart.inlineData.mimeType,
            source: 'gemini'
        };
    }

    /**
     * Genera imagen usando Pollinations.ai (vía proxy).
     * Fallback gratuito sin límites estrictos.
     * 
     * @param {string} userPrompt - Descripción de la imagen
     * @returns {Promise<{imageData: string, mimeType: string, source: string}>}
     */
    async generateWithPollinations(userPrompt) {
        // Enriquecer el prompt para calidad y formato vertical
        const enrichedPrompt = `Beautiful vertical portrait image, vibrant and detailed, suitable as puzzle: ${userPrompt}. No text, no watermarks.`;

        const response = await fetch(this.pollinationsEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                prompt: enrichedPrompt,
                width: 576,
                height: 1024
            })
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMsg = errorData?.error?.message || `Error HTTP ${response.status}`;
            throw new Error(`Error de Pollinations: ${errorMsg}`);
        }

        const data = await response.json();
        const imagePart = this.extractImageFromResponse(data);

        if (!imagePart) {
            throw new Error('Pollinations no generó una imagen. Intenta con otro prompt.');
        }

        return {
            imageData: imagePart.inlineData.data,
            mimeType: imagePart.inlineData.mimeType,
            source: 'pollinations'
        };
    }

    /**
     * Extrae la parte de imagen de la respuesta (formato unificado).
     * Tanto Gemini como Pollinations devuelven el mismo formato.
     * 
     * @param {Object} responseData - Respuesta JSON de la API
     * @returns {Object|null} La parte con inlineData, o null si no existe
     */
    extractImageFromResponse(responseData) {
        if (!responseData.candidates || responseData.candidates.length === 0) {
            return null;
        }

        const parts = responseData.candidates[0]?.content?.parts || [];

        for (const part of parts) {
            if (part.inlineData && part.inlineData.data) {
                return part;
            }
        }

        return null;
    }

    /**
     * Convierte la respuesta a un Data URL válido para <img src>.
     * 
     * @param {string} base64Data - Datos base64 de la imagen
     * @param {string} mimeType - Tipo MIME (ej: 'image/png')
     * @returns {string} Data URL completo
     */
    static toDataURL(base64Data, mimeType) {
        return `data:${mimeType};base64,${base64Data}`;
    }
}

// Exportar para uso global
window.GeminiImageGenerator = GeminiImageGenerator;
