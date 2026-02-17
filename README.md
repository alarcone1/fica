# Fika Puzzle - Bloques Magnéticos

Una PWA (Progressive Web App) de rompecabezas con mecánica de intercambio simple y diseño 9:16. Desarrollada para ser un descanso mental agradable.

## Características Principales

### 🎮 Juego
- **6 Niveles de Dificultad**: 4x4 (Principiante) hasta 9x9 (Maestro)
- **Mecánica Simple**: Intercambio de piezas por drag & drop
- **Efecto Fika**: Animación de victoria con glow cromático
- **Sistema de Pistas**: Vista previa de la imagen completa

### 🖼️ Galería de Imágenes
- **Persistencia**: Almacenamiento en IndexedDB
- **Favoritos**: Marca imágenes preferidas con ⭐
- **Filtros**: Todas, Favoritas, Subidas, IA
- **Ordenamiento**: Más recientes, más antiguas, favoritas primero
- **Badge "NUEVA"**: Identifica imágenes subidas en las últimas 24h

### 🤖 Generación con IA
- **Gemini API**: Integración con Google AI
- **Rate Limiter**: 15 imágenes por día
- **Prompts Predefinidos**: 6 estilos en inglés para mejores resultados
- **Historial**: Guarda tus prompts usados recientemente

### 💾 Backup y Datos
- **Exportar**: Guarda tu galería en archivo JSON
- **Importar**: Restaura desde archivo de backup
- **Limpieza**: Elimina imágenes no usadas en 30+ días

## Sistema de Diseño Fika

### Paleta de Colores

| Elemento | Color | Uso |
|----------|-------|-----|
| **Lino** | `#FFFDF7` | Fondo base |
| **Mandarina** | `#F4A261` | Elementos activos, hover |
| **Menta** | `#A8E6CF` | Badge "NUEVA", éxito |
| **Coral** | `#FF6F61` | CTAs, eliminar, victoria |
| **Texto Primario** | `#3A3A3A` | Títulos |
| **Texto Secundario** | `#8A8A7A` | Descripciones |

### Principios
- **Sin sombras negras/grises**: Solo glows cromáticos (Mandarina, Menta, Coral)
- **Bordes redondeados**: 8-12px para suavidad
- **Transiciones suaves**: 0.2s-0.3s con easing cúbico
- **Feedback inmediato**: Hover states visuales claros

## Estructura del Proyecto

```
fika/
├── index.html              # Punto de entrada
├── manifest.json           # Configuración PWA
├── sw.js                   # Service Worker
├── css/
│   └── styles.css          # Estilos con Sistema Fika
├── js/
│   ├── app.js              # Aplicación principal
│   ├── puzzle.js           # Lógica del puzzle
│   ├── drag-drop.js        # Drag & drop
│   ├── gallery.js          # Galería con IndexedDB
│   ├── rate-limiter.js     # Límite de generación IA
│   ├── prompt-manager.js   # Gestión de prompts
│   ├── backup-manager.js   # Exportar/Importar
│   ├── gemini.js           # Cliente Gemini API
│   ├── victory.js          # Animación de victoria
│   └── notify.js           # Notificaciones toast
└── assets/
    └── icons/              # Iconos SVG
```

## Instalación y Uso

### Desarrollo Local

1. Clona o descarga el proyecto
2. Sirve los archivos con un servidor web local:
   ```bash
   # Usando Python 3
   python -m http.server 8080
   
   # Usando Node.js
   npx serve .
   ```
3. Abre `http://localhost:8080` en tu navegador

### Instalación como PWA

1. Abre la app en Chrome, Edge, o Safari
2. Haz clic en "Agregar a pantalla de inicio"
3. La app se instalará y funcionará offline

## Cómo Jugar

1. **Selecciona Dificultad**: Elige entre 4x4 (Principiante) hasta 9x9 (Maestro)
2. **Selecciona Imagen**:
   - **Placeholder**: Imagen demo generada automáticamente
   - **Subir Imagen**: Carga tu propia imagen (se guarda en galería)
   - **Generar con IA**: Crea imágenes con Gemini (15/día)
3. **Arrastra Piezas**: Intercambia piezas arrastrándolas
4. **Completa el Puzzle**: Todas las piezas en su lugar activan la animación de victoria

## API de Gemini

Para habilitar la generación de imágenes con IA:

1. Obtén una API key de [Google AI Studio](https://aistudio.google.com/)
2. Crea un archivo `config.js` en la raíz:

```javascript
const CONFIG = {
  GEMINI_API_KEY: 'tu-api-key-aqui'
};
```

La app usará automáticamente la API key configurada.

## Tecnologías

- **Vanilla JavaScript**: Sin frameworks, máxima performance
- **IndexedDB**: Almacenamiento local de imágenes
- **CSS Grid/Flexbox**: Layout responsive 9:16
- **Pointer Events**: Soporte táctil y mouse
- **Service Worker**: Funcionamiento offline
- **Lucide Icons**: Iconos vectoriales limpios

## Compatibilidad

- Chrome 80+
- Safari 13+
- Firefox 75+
- Edge 80+
- iOS Safari 13+
- Chrome Android 80+

## Notas de Desarrollo

- Las piezas usan `background-position` para mostrar secciones de la imagen
- La galería usa IndexedDB (`FikaPuzzleGalleryV2`) para persistencia
- Los tooltips personalizados evitan el nativo del navegador
- El aspect ratio 9:16 se mantiene con CSS `aspect-ratio`
- Rate limiter usa localStorage para contar generaciones diarias

## Licencia

MIT License - Libre para usar y modificar

## Autor

Desarrollada como PWA de Fika Puzzle - Un descanso mental agradable
