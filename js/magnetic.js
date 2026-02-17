/**
 * MagneticSystem — Sistema de Bloques Magnéticos
 * 
 * Detecta piezas adyacentes que están en posición correcta relativa
 * y las agrupa en "bloques" que se mueven como una unidad.
 * 
 * Usa BFS (Breadth-First Search) para encontrar componentes conectados.
 */

class MagneticSystem {
    constructor(puzzle) {
        this.puzzle = puzzle;
        // Mapa de bloques: blockId → [piezas]
        this.blocks = new Map();
        // Mapa inverso: pieceId → blockId
        this.pieceToBlock = new Map();
        this.nextBlockId = 0;
    }

    /**
     * Detecta todos los bloques magnéticos después de un movimiento.
     * Dos piezas se unen si:
     * 1. Son adyacentes en la cuadrícula actual.
     * 2. También son adyacentes en la imagen original (posición correcta).
     * 3. La diferencia relativa entre sus posiciones actuales coincide
     *    con la diferencia relativa de sus posiciones correctas.
     */
    detectBlocks() {
        const pieces = this.puzzle.pieces;
        const size = this.puzzle.size;

        // Limpiar bloques anteriores
        this.blocks.clear();
        this.pieceToBlock.clear();
        this.nextBlockId = 0;

        // Remover clase magnética de todas las piezas
        pieces.forEach(p => {
            if (p.element) p.element.classList.remove('magnetic');
        });

        // Crear mapa de posiciones actuales para búsqueda rápida
        const grid = new Map();
        pieces.forEach(p => {
            grid.set(`${p.currentRow},${p.currentCol}`, p);
        });

        // BFS para detectar componentes conectados
        const visited = new Set();
        const directions = [
            [-1, 0], // arriba
            [1, 0],  // abajo
            [0, -1], // izquierda
            [0, 1]   // derecha
        ];

        pieces.forEach(piece => {
            if (visited.has(piece.id)) return;

            // Iniciar BFS desde esta pieza
            const queue = [piece];
            const block = [piece];
            visited.add(piece.id);

            while (queue.length > 0) {
                const current = queue.shift();

                for (const [dr, dc] of directions) {
                    const neighborRow = current.currentRow + dr;
                    const neighborCol = current.currentCol + dc;

                    // Verificar límites
                    if (neighborRow < 0 || neighborRow >= size ||
                        neighborCol < 0 || neighborCol >= size) continue;

                    const neighbor = grid.get(`${neighborRow},${neighborCol}`);
                    if (!neighbor || visited.has(neighbor.id)) continue;

                    // Verificar si la relación posicional es correcta:
                    // La diferencia actual entre las dos piezas debe coincidir
                    // con la diferencia de sus posiciones correctas.
                    const actualDeltaRow = neighbor.currentRow - current.currentRow;
                    const actualDeltaCol = neighbor.currentCol - current.currentCol;
                    const correctDeltaRow = neighbor.correctRow - current.correctRow;
                    const correctDeltaCol = neighbor.correctCol - current.correctCol;

                    if (actualDeltaRow === correctDeltaRow && actualDeltaCol === correctDeltaCol) {
                        // ¡Conexión magnética! Agregar al bloque
                        visited.add(neighbor.id);
                        queue.push(neighbor);
                        block.push(neighbor);
                    }
                }
            }

            // Solo registrar bloques de más de una pieza
            if (block.length > 1) {
                const blockId = this.nextBlockId++;
                this.blocks.set(blockId, block);
                block.forEach(p => {
                    this.pieceToBlock.set(p.id, blockId);
                    if (p.element) p.element.classList.add('magnetic');
                });
            }
        });
    }

    /**
     * Obtiene todas las piezas del bloque al que pertenece una pieza.
     * Retorna null si la pieza no pertenece a ningún bloque.
     */
    getBlock(piece) {
        const blockId = this.pieceToBlock.get(piece.id);
        if (blockId === undefined) return null;
        return this.blocks.get(blockId);
    }

    /**
     * Verifica si una pieza pertenece a un bloque magnético.
     */
    isInBlock(piece) {
        return this.pieceToBlock.has(piece.id);
    }
}

// Exportar para uso global
window.MagneticSystem = MagneticSystem;
