/**
 * Creates the drawing overlay and its event handlers for a Leaflet map.
 *
 * Shapes are stored as geographic points (latitude and longitude), allowing the
 * canvas to be redrawn at the correct screen position whenever the map moves.
 *
 * @param {import("leaflet").Map} map Leaflet map instance that receives drawings.
 * @returns {{
 *   setTool: (toolName: "pan"|"paint"|"zone"|"arrow") => void,
 *   setColor: (colorName: "blue"|"red"|"green"|"yellow") => void,
 *   clearShapes: () => void,
 *   redraw: () => void,
 *   getShapes: () => Array<{type: string, color: string, points: Array<{lat: number, lng: number}>}>
 * }} Drawing controller public API.
 */
export function createDrawController(map) {
    const drawPane = map.getPane("DrawPane") || map.createPane("DrawPane");
    drawPane.style.zIndex = 450;
    drawPane.style.pointerEvents = "none";

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    let activeColor = "#FF2900";
    drawPane.appendChild(canvas);

    let lastPanPos = null;

    const state = {
        /** @type {"pan"|"paint"|"zone"|"arrow"} */
        tool: "pan",
        isDrawing: false,
        shapes: [],
        currentShape: null
    };

    /** Resizes the canvas to the map viewport and redraws all stored shapes. */
    function resizeAndRedraw() {
        const size = map.getSize();
        canvas.width = size.x;
        canvas.height = size.y;

        const topLeft = map.containerPointToLayerPoint([0, 0]);
        L.DomUtil.setPosition(canvas, topLeft);
        redraw();
    }

    /** Clears and redraws every shape in the current map view. */
    function redraw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (const shape of state.shapes) {
            if (shape.points.length < 2) continue;

            const strokeColor = shape.color || activeColor;
            const pts = shape.points.map((pt) => {
                const layerPt = map.latLngToLayerPoint([pt.lat, pt.lng]);
                return map.layerPointToContainerPoint(layerPt);
            });

            if (shape.type === "zone") {
                drawFrontline(ctx, pts, strokeColor);    
            } else if (shape.type === "arrow") {
                drawArrow(ctx, pts, strokeColor);
            } else { // Freehand paint
                ctx.save();
                ctx.beginPath();
                pts.forEach((p, i) => {
                    if (i === 0) ctx.moveTo(p.x, p.y);
                    else ctx.lineTo(p.x, p.y);
                });
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
                ctx.shadowBlur = 8;
                ctx.strokeStyle = strokeColor;
                ctx.lineWidth = 5;
                ctx.stroke();
                ctx.restore();
            }
        }
    }

    map._container.addEventListener("contextmenu", (e) => {
        if (state.tool !== "pan" || lastPanPos !== null) {
            e.preventDefault();
        }
    });

    /**
     * Changes the active interaction mode.
     * Drawing modes disable Leaflet dragging; pan mode enables it.
     * @param {"pan"|"paint"|"zone"|"arrow"} newTool
     */
    function setTool(newTool) {
        state.tool = newTool;
        state.isDrawing = false;
        state.currentShape = null;
        lastPanPos = null;

        if (newTool === "pan") {
            drawPane.style.pointerEvents = "none";
            map.dragging.enable();
        } else {
            drawPane.style.pointerEvents = "auto";
            map.dragging.disable();
        }
    }

    /** Removes every drawn shape and redraws the empty canvas. */
    function clearShapes() {
        state.shapes = [];
        state.currentShape = null;
        redraw();
    }

    /**
     * Selects a drawing color by its public color name.
     * @param {"blue"|"red"|"green"|"yellow"} colorName
     */
    function setColor(colorName) {
        const colors = {
            blue: "#0051FF",
            red: "#FF2900",
            yellow: "#F2FF00",
            green: "#00ff00"
        };
        if (colors[colorName]) {
            activeColor = colors[colorName];
        }
    }

    canvas.addEventListener("mousedown", (e) => {
        if (state.tool === "pan") return;

        // Oikea hiiren nappi -> panoroi karttaa suoraan
        if (e.button === 2) {
            state.isDrawing = false;
            state.currentShape = null;
            lastPanPos = { x: e.clientX, y: e.clientY };
            return;
        }

        // Vain vasen hiiren nappi piirtää
        if (e.button !== 0) return;

        const rect = canvas.getBoundingClientRect();
        const latlng = map.containerPointToLatLng([
            e.clientX - rect.left,
            e.clientY - rect.top
        ]);

        state.isDrawing = true;
        state.currentShape = {
            type: state.tool,
            color: activeColor,
            points: [{ lat: latlng.lat, lng: latlng.lng }]
        };
        state.shapes.push(state.currentShape);
    });

    canvas.addEventListener("mousemove", (e) => {
        if (lastPanPos !== null) {
            const dx = e.clientX - lastPanPos.x;
            const dy = e.clientY - lastPanPos.y;
            lastPanPos = { x: e.clientX, y: e.clientY };
            map.panBy([-dx, -dy], { animate: false });
            return;
        }

        if (!state.isDrawing || !state.currentShape) return;

        const rect = canvas.getBoundingClientRect();
        const latlng = map.containerPointToLatLng([
            e.clientX - rect.left,
            e.clientY - rect.top
        ]);

        state.currentShape.points.push({ lat: latlng.lat, lng: latlng.lng });
        redraw();
    });

    window.addEventListener("mouseup", (e) => {
        if (e.button === 2) {
            lastPanPos = null;
        }
        if (e.button === 0) {
            state.isDrawing = false;
            state.currentShape = null;
        }
    });

    map.on("move zoom resize viewreset", resizeAndRedraw);
    resizeAndRedraw();

    return {
        setTool,
        setColor,
        clearShapes,
        redraw,
        getShapes: () => state.shapes
    };
}

/**
 * Draws a frontline as a line with evenly spaced triangular markers.
 * @param {CanvasRenderingContext2D} ctx Canvas drawing context.
 * @param {Array<{x: number, y: number}>} pts Container-space points.
 * @param {string} color Stroke and marker fill color.
 */
function drawFrontline(ctx, pts, color) {
    if (pts.length < 2) return;

    const step = 18;
    const spikeLen = 8;
    const halfWidth = 5;

    ctx.save();
    ctx.beginPath();
    pts.forEach((p, i) => {
        if(i===0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
    });
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
    ctx.shadowBlur = 8;
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.restore();

    let carry = step / 2;

    ctx.save();
    ctx.fillStyle = color;
    ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
    ctx.shadowBlur = 5;

    for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const segLen = Math.hypot(dx, dy);

        if (segLen < 0.001) continue;

        const tx = dx / segLen;
        const ty = dy / segLen;
        const nx = -ty;
        const ny = tx;

        let dist = carry;
        while (dist <= segLen) {
            const t = dist / segLen;
            const mx = a.x + dx * t;
            const my = a.y + dy * t;

            const tipX = mx + nx * spikeLen;
            const tipY = my + ny * spikeLen;
            const leftX = mx - tx * halfWidth;
            const leftY = my - ty * halfWidth;
            const rightX = mx + tx * halfWidth;
            const rightY = my + ty * halfWidth;

            ctx.beginPath();
            ctx.moveTo(leftX, leftY);
            ctx.lineTo(tipX, tipY);
            ctx.lineTo(rightX, rightY);
            ctx.closePath();
            ctx.fill();

            dist += step;
        }

        carry = dist - segLen;
    }

    ctx.restore();
}

/**
 * Draws an arrow from the first point to the last point in the path.
 * The line follows the endpoints, with a filled arrowhead at the last point.
 * Paths shorter than 4 pixels or containing fewer than two points are ignored.
 * @param {CanvasRenderingContext2D} ctx Canvas drawing context.
 * @param {Array<{x: number, y: number}>} pts Container-space points defining the arrow.
 * @param {string} color Stroke and arrowhead fill color.
 */
function drawArrow(ctx, pts, color) {
    if (pts.length < 2) return;

    const start = pts[0];
    const end = pts[pts.length -1];

    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    if (len < 4) return;

    const tx = dx / len;
    const ty = dy / len;
    const nx = -ty;
    const ny = tx;

    const headLen = Math.min(22, len*0.45);
    const headHalfWidth = headLen * 0.55;

    const baseX = end.x - tx * headLen;
    const baseY = end.y - ty * headLen;

    const leftX = baseX + nx * headHalfWidth;
    const leftY = baseY + ny * headHalfWidth;
    const rightX = baseX - nx * headHalfWidth;
    const rightY = baseY - ny * headHalfWidth;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
    ctx.shadowBlur = 8;

    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(baseX, baseY);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(leftX, leftY);
    ctx.lineTo(rightX, rightY);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    ctx.restore();
}