export function createDrawController(map) {
    const drawPane = map.createPane("DrawPane");
    drawPane.style.zIndex = 450;
    drawPane.style.pointerEvents = "none";

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    let activeColor = "#FF2900"
    drawPane.appendChild(canvas);

    const state = {
        tool: "pan", // 'pan' | 'paint' | 'zone' | 'arrow'
        isDrawing: false,
        shapes: [],
        currentShape: null
    };

    function resizeAndRedraw() {
        const size = map.getSize();
        canvas.width = size.x;
        canvas.height = size.y;

        const topLeft = map.containerPointToLayerPoint([0, 0]);
        L.DomUtil.setPosition(canvas, topLeft);
        redraw();
    }

    function redraw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        for (const shape of state.shapes) {
            if (shape.points.length < 2) continue;

            ctx.beginPath();
            shape.points.forEach((pt, i) => {
                const layerPt = map.latLngToLayerPoint([pt.lat, pt.lng]);
                const cPt = map.layerPointToContainerPoint(layerPt);
                if (i === 0) ctx.moveTo(cPt.x, cPt.y);
                else ctx.lineTo(cPt.x, cPt.y);
            });

            ctx.strokeStyle =  shape.color || activeColor;
            ctx.lineWidth = 4;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.stroke();
            ctx.save();
            ctx.shadowColor = "rgba(0, 0, 0, 0.75)";
            ctx.shadowBlur = 8;
            ctx.strokeStyle = shape.color;
            ctx.lineWidth = 5;
            ctx.stroke();
            ctx.restore();
        }
    }

    function setTool(newTool) {
        state.tool = newTool;
        const drawingActive = newTool !== "pan";

        if (drawingActive) {
            map.dragging.disable();
            drawPane.style.pointerEvents = "auto";
        } else {
            map.dragging.enable();
            drawPane.style.pointerEvents = "none";
        }
    }

    function clearShapes() {
        state.shapes = [];
        state.currentShape = null;
        redraw();
    }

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
        if (!state.isDrawing || !state.currentShape) return;

        const rect = canvas.getBoundingClientRect();
        const latlng = map.containerPointToLatLng([
            e.clientX - rect.left,
            e.clientY - rect.top
        ]);

        state.currentShape.points.push({ lat: latlng.lat, lng: latlng.lng });
        redraw();
    });

    window.addEventListener("mouseup", () => {
        state.isDrawing = false;
        state.currentShape = null;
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