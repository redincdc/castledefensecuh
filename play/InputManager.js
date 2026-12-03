/**
 * InputManager handles canvas interactions, coordinate scaling, and world input events.
 */
class InputManager {
    constructor(scene) {
        this.scene = scene;
        this.canvas = scene.canvas;
        this.setupListeners();
    }

    setupListeners() {
        console.log("InputManager: setting up listeners...");
        const canvas = this.canvas;
        // Pointer events cover mouse and touch. Keep mouse listeners only where PointerEvent is missing
        // so a tap is not handled twice.
        if (window.PointerEvent) {
            canvas.addEventListener('pointerdown', (e) => {
                if (!e.isPrimary) return;
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                if (e.pointerType !== 'mouse') { try { e.preventDefault(); } catch (err) {} }
                this.handleMouseDown(e);
            });
            canvas.addEventListener('pointermove', (e) => {
                if (!e.isPrimary) return;
                this.handleMouseMove(e);
            });
            canvas.addEventListener('pointerup', (e) => this.handleMouseUp(e));
            canvas.addEventListener('pointercancel', (e) => this.handleMouseUp(e));
        } else {
            canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
            canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
            canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
            canvas.addEventListener('mouseleave', (e) => this.handleMouseUp(e));
        }
    }

    getCanvasCoords(e) {
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    }

    handleMouseDown(e) {
        if (!this.scene.gameStateManager.isPlaying || this.scene.gameStateManager.isPaused) return;
        const coords = this.getCanvasCoords(e);
        const x = coords.x;
        const y = coords.y;
        this.scene.handleMouseDown(e, x, y);
    }

    handleMouseMove(e) {
        const coords = this.getCanvasCoords(e);
        const x = coords.x;
        const y = coords.y;
        this.scene.handleMouseMove(e, x, y);
    }

    handleMouseUp(e) {
        this.scene.handleMouseUp(e);
    }
}
