/**
 * InputManager handles canvas interactions, coordinate scaling, and world input events.
 * v5.30: one finger taps the board. Two fingers pinch-zoom and pan, clamped to the map.
 */
class InputManager {
    constructor(scene) {
        this.scene = scene;
        this.canvas = scene.canvas;
        this._pts = new Map();
        this._tap = null;
        this._pinch = null;
        this.setupListeners();
    }

    setupListeners() {
        console.log("InputManager: setting up listeners...");
        const canvas = this.canvas;
        const slot = document.getElementById('boardSlot') || canvas;
        if (window.PointerEvent) {
            canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
            canvas.addEventListener('pointermove', (e) => this._onPointerMove(e));
            canvas.addEventListener('pointerup', (e) => this._onPointerUp(e));
            canvas.addEventListener('pointercancel', (e) => this._onPointerUp(e));
        } else {
            canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
            canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
            canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
            canvas.addEventListener('mouseleave', (e) => this.handleMouseUp(e));
        }
        slot.addEventListener('wheel', (e) => this._onWheel(e), { passive: false });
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
        this.scene.handleMouseDown(e, coords.x, coords.y);
    }

    handleMouseMove(e) {
        const coords = this.getCanvasCoords(e);
        this.scene.handleMouseMove(e, coords.x, coords.y);
    }

    handleMouseUp(e) {
        this.scene.handleMouseUp(e);
    }

    _onPointerDown(e) {
        if (!e.isPrimary && e.pointerType === 'mouse') return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.pointerType !== 'mouse') { try { e.preventDefault(); } catch (err) {} }
        try { this.canvas.setPointerCapture(e.pointerId); } catch (err) {}
        this._pts.set(e.pointerId, { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY });
        if (this._pts.size === 1) {
            this._tap = { id: e.pointerId, x: e.clientX, y: e.clientY };
            this._pinch = null;
        } else {
            this._tap = null;
            this._rememberPinch();
        }
    }

    _onPointerMove(e) {
        const pt = this._pts.get(e.pointerId);
        if (pt) { pt.x = e.clientX; pt.y = e.clientY; }
        if (this._pts.size >= 2) {
            if (e.pointerType !== 'mouse') { try { e.preventDefault(); } catch (err) {} }
            this._applyPinch();
            return;
        }
        if (!e.isPrimary && e.pointerType !== 'mouse') return;
        this.handleMouseMove(e);
    }

    _onPointerUp(e) {
        const tap = this._tap;
        const moved = this._pts.get(e.pointerId);
        this._pts.delete(e.pointerId);
        try { this.canvas.releasePointerCapture(e.pointerId); } catch (err) {}
        if (this._pts.size >= 2) {
            this._rememberPinch();
        } else {
            this._pinch = null;
        }
        if (!tap || tap.id !== e.pointerId) return;
        this._tap = null;
        const dx = (moved ? moved.x : e.clientX) - tap.x;
        const dy = (moved ? moved.y : e.clientY) - tap.y;
        if (dx * dx + dy * dy > 18 * 18) return;
        this.handleMouseDown(e);
    }

    _rememberPinch() {
        const pair = this._pair();
        if (!pair) return;
        const cam = window.cdcBoardCamera || { scale: 1, x: 0, y: 0 };
        this._pinch = {
            dist: Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y) || 1,
            midX: (pair[0].x + pair[1].x) / 2,
            midY: (pair[0].y + pair[1].y) / 2,
            scale: cam.scale || 1,
            x: cam.x || 0,
            y: cam.y || 0
        };
    }

    _applyPinch() {
        const pair = this._pair();
        if (!pair || !this._pinch || typeof window.cdcZoomBoardAt !== 'function') return;
        const dist = Math.hypot(pair[0].x - pair[1].x, pair[0].y - pair[1].y) || 1;
        const midX = (pair[0].x + pair[1].x) / 2;
        const midY = (pair[0].y + pair[1].y) / 2;
        const raw = this._pinch.scale * (dist / this._pinch.dist);
        const next = Math.min(2.5, Math.max(1, raw));
        // Pan is the movement of the pinch midpoint, expressed in the slot.
        const slot = document.getElementById('boardSlot');
        const rect = slot ? slot.getBoundingClientRect() : { left: 0, top: 0 };
        const cam = window.cdcBoardCamera;
        const sx0 = this._pinch.midX - rect.left;
        const sy0 = this._pinch.midY - rect.top;
        const localX = (sx0 - this._pinch.x) / this._pinch.scale;
        const localY = (sy0 - this._pinch.y) / this._pinch.scale;
        cam.scale = next;
        cam.x = (midX - rect.left) - localX * next;
        cam.y = (midY - rect.top) - localY * next;
        if (window.cdcClampBoardCamera) window.cdcClampBoardCamera();
    }

    _pair() {
        if (this._pts.size < 2) return null;
        const all = [];
        this._pts.forEach(p => all.push(p));
        return [all[0], all[1]];
    }

    _onWheel(e) {
        if (typeof window.cdcZoomBoardAt !== 'function') return;
        e.preventDefault();
        const cam = window.cdcBoardCamera || { scale: 1 };
        const dy = e.deltaMode === 1 ? e.deltaY * 16 : (e.deltaMode === 2 ? e.deltaY * 120 : e.deltaY);
        const factor = Math.exp(-dy * 0.0016);
        window.cdcZoomBoardAt(e.clientX, e.clientY, (cam.scale || 1) * factor);
    }
}
