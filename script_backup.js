// Canvas and Image Variables
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
let originalImage = null;
let currentImage = null;

// Drawing Canvas
let drawingCanvas = null;
let drawingCtx = null;
let isDrawing = false;
let lastX = 0;
let lastY = 0;

// State Variables
let currentTool = 'move';
let filters = {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    hue: 0,
    filter: 'none'
};

let transformations = {
    rotation: 0,
    flipH: false,
    flipV: false
};

// Crop Variables
let cropBox = null;
let cropStartX = 0;
let cropStartY = 0;
let isDraggingCrop = false;
let isResizingCrop = false;
let resizeHandle = null;

// Drawing Settings
let brushSettings = {
    color: '#ff0000',
    size: 5,
    opacity: 100
};

// Text Settings
let textSettings = {
    text: '',
    color: '#000000',
    size: 30,
    font: 'Arial'
};

let textElements = [];

// Initialize Particles
function createParticles() {
    const particlesContainer = document.getElementById('particles');
    const particleCount = 50;

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        
        const size = Math.random() * 5 + 2;
        const startX = Math.random() * 100;
        const duration = Math.random() * 10 + 10;
        const delay = Math.random() * 5;
        
        particle.style.width = `${size}px`;
        particle.style.height = `${size}px`;
        particle.style.left = `${startX}%`;
        particle.style.animationDuration = `${duration}s`;
        particle.style.animationDelay = `${delay}s`;
        
        particlesContainer.appendChild(particle);
    }
}

// Image Upload Handler
document.getElementById('imageInput').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
            const img = new Image();
            img.onload = function() {
                originalImage = img;
                currentImage = img;
                
                // Update canvas size
                const maxWidth = 1000;
                const maxHeight = 600;
                let width = img.width;
                let height = img.height;
                
                if (width > maxWidth || height > maxHeight) {
                    const ratio = Math.min(maxWidth / width, maxHeight / height);
                    width *= ratio;
                    height *= ratio;
                }
                
                canvas.width = width;
                canvas.height = height;
                
                // Reset all filters and transformations
                resetFilters();
                resetTransformations();
                
                // Show canvas, hide empty state
                document.getElementById('emptyState').style.display = 'none';
                canvas.style.display = 'block';
                
                // Enable buttons
                document.getElementById('downloadBtn').disabled = false;
                document.getElementById('resetBtn').disabled = false;
                
                // Initialize drawing canvas
                initDrawingCanvas();
                
                // Update info panel
                updateImageInfo(file, width, height);
                
                // Draw image
                applyFilters();
            };
            img.src = event.target.result;
        };
        reader.readAsDataURL(file);
    }
});

// Update Image Info
function updateImageInfo(file, width, height) {
    const infoPanel = document.getElementById('infoPanel');
    const sizeElement = document.getElementById('imageSize');
    const formatElement = document.getElementById('imageFormat');
    
    const sizeKB = (file.size / 1024).toFixed(2);
    sizeElement.textContent = `${width} × ${height} px (${sizeKB} KB)`;
    
    const format = file.type.split('/')[1].toUpperCase();
    formatElement.textContent = format;
    
    infoPanel.style.display = 'flex';
}

// Filter Buttons
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        
        filters.filter = this.dataset.filter;
        applyFilters();
    });
});

// Slider Controls
const brightnessSlider = document.getElementById('brightness');
const contrastSlider = document.getElementById('contrast');
const saturationSlider = document.getElementById('saturation');
const hueSlider = document.getElementById('hue');

brightnessSlider.addEventListener('input', function() {
    filters.brightness = this.value;
    document.getElementById('brightnessValue').textContent = `${this.value}%`;
    applyFilters();
});

contrastSlider.addEventListener('input', function() {
    filters.contrast = this.value;
    document.getElementById('contrastValue').textContent = `${this.value}%`;
    applyFilters();
});

saturationSlider.addEventListener('input', function() {
    filters.saturation = this.value;
    document.getElementById('saturationValue').textContent = `${this.value}%`;
    applyFilters();
});

hueSlider.addEventListener('input', function() {
    filters.hue = this.value;
    document.getElementById('hueValue').textContent = `${this.value}°`;
    applyFilters();
});

// Transform Buttons
document.getElementById('rotateLeft').addEventListener('click', function() {
    transformations.rotation = (transformations.rotation - 90) % 360;
    applyFilters();
});

document.getElementById('rotateRight').addEventListener('click', function() {
    transformations.rotation = (transformations.rotation + 90) % 360;
    applyFilters();
});

document.getElementById('flipHorizontal').addEventListener('click', function() {
    transformations.flipH = !transformations.flipH;
    applyFilters();
});

document.getElementById('flipVertical').addEventListener('click', function() {
    transformations.flipV = !transformations.flipV;
    applyFilters();
});

// Apply All Filters
function applyFilters() {
    if (!originalImage) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Save context state
    ctx.save();
    
    // Apply transformations
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((transformations.rotation * Math.PI) / 180);
    
    let scaleX = transformations.flipH ? -1 : 1;
    let scaleY = transformations.flipV ? -1 : 1;
    ctx.scale(scaleX, scaleY);
    
    // Build filter string
    let filterString = '';
    filterString += `brightness(${filters.brightness}%) `;
    filterString += `contrast(${filters.contrast}%) `;
    filterString += `saturate(${filters.saturation}%) `;
    filterString += `hue-rotate(${filters.hue}deg) `;
    
    // Apply preset filters
    switch(filters.filter) {
        case 'grayscale':
            filterString += 'grayscale(100%) ';
            break;
        case 'sepia':
            filterString += 'sepia(100%) ';
            break;
        case 'invert':
            filterString += 'invert(100%) ';
            break;
        case 'blur':
            filterString += 'blur(5px) ';
            break;
        case 'vintage':
            filterString += 'sepia(50%) contrast(120%) brightness(90%) ';
            break;
    }
    
    ctx.filter = filterString;
    
    // Draw image
    if (transformations.rotation % 180 === 0) {
        ctx.drawImage(originalImage, -canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
    } else {
        ctx.drawImage(originalImage, -canvas.height / 2, -canvas.width / 2, canvas.height, canvas.width);
    }
    
    // Restore context state
    ctx.restore();
    
    // Update drawing canvas position and size
    if (drawingCanvas) {
        drawingCanvas.width = canvas.width;
        drawingCanvas.height = canvas.height;
        const rect = canvas.getBoundingClientRect();
        const containerRect = canvas.parentElement.getBoundingClientRect();
        drawingCanvas.style.left = (rect.left - containerRect.left) + 'px';
        drawingCanvas.style.top = (rect.top - containerRect.top) + 'px';
        drawingCanvas.style.width = canvas.width + 'px';
        drawingCanvas.style.height = canvas.height + 'px';
    }
}

// Reset Filters
function resetFilters() {
    filters = {
        brightness: 100,
        contrast: 100,
        saturation: 100,
        hue: 0,
        filter: 'none'
    };
    
    document.getElementById('brightness').value = 100;
    document.getElementById('contrast').value = 100;
    document.getElementById('saturation').value = 100;
    document.getElementById('hue').value = 0;
    
    document.getElementById('brightnessValue').textContent = '100%';
    document.getElementById('contrastValue').textContent = '100%';
    document.getElementById('saturationValue').textContent = '100%';
    document.getElementById('hueValue').textContent = '0°';
    
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    document.querySelector('[data-filter="none"]').classList.add('active');
}

// Reset Transformations
function resetTransformations() {
    transformations = {
        rotation: 0,
        flipH: false,
        flipV: false
    };
}

// Reset Button
document.getElementById('resetBtn').addEventListener('click', function() {
    if (!originalImage) return;
    
    resetFilters();
    resetTransformations();
    
    // Clear drawing
    if (drawingCanvas) {
        drawingCtx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
    }
    
    // Remove all text elements
    textElements.forEach(el => el.remove());
    textElements = [];
    
    // Remove crop box
    removeCropBox();
    
    // Switch to move tool
    switchTool('move');
    
    applyFilters();
});

// Download Button
document.getElementById('downloadBtn').addEventListener('click', function() {
    if (!originalImage) return;
    
    // Create temporary canvas for export
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const exportCtx = exportCanvas.getContext('2d');
    
    // Draw main canvas
    exportCtx.drawImage(canvas, 0, 0);
    
    // Draw drawing layer
    if (drawingCanvas) {
        exportCtx.drawImage(drawingCanvas, 0, 0);
    }
    
    // Draw text elements
    textElements.forEach(textEl => {
        const text = textEl.childNodes[0].textContent;
        const x = parseFloat(textEl.style.left);
        const y = parseFloat(textEl.style.top);
        const fontSize = parseFloat(textEl.style.fontSize);
        const fontFamily = textEl.style.fontFamily;
        const color = textEl.style.color;
        
        exportCtx.font = `${fontSize}px ${fontFamily}`;
        exportCtx.fillStyle = color;
        exportCtx.fillText(text, x, y + fontSize);
    });
    
    // Get format and quality
    const format = document.getElementById('exportFormat').value;
    const quality = document.getElementById('quality').value / 100;
    
    // Download
    const link = document.createElement('a');
    link.download = `pixelcraft-edited-${Date.now()}.${format}`;
    
    if (format === 'png') {
        link.href = exportCanvas.toDataURL('image/png');
    } else if (format === 'jpeg') {
        link.href = exportCanvas.toDataURL('image/jpeg', quality);
    } else if (format === 'webp') {
        link.href = exportCanvas.toDataURL('image/webp', quality);
    }
    
    link.click();
});

// Keyboard Shortcuts
document.addEventListener('keydown', function(e) {
    if (!originalImage) return;
    
    // Ctrl/Cmd + S = Download
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        document.getElementById('downloadBtn').click();
    }
    
    // Ctrl/Cmd + R = Reset
    if ((e.ctrlKey || e.metaKey) && e.key === 'r') {
        e.preventDefault();
        document.getElementById('resetBtn').click();
    }
    
    // Arrow Keys = Rotate
    if (e.key === 'ArrowLeft') {
        document.getElementById('rotateLeft').click();
    }
    if (e.key === 'ArrowRight') {
        document.getElementById('rotateRight').click();
    }
});

// Drag and Drop
const canvasContainer = document.getElementById('canvasContainer');

canvasContainer.addEventListener('dragover', function(e) {
    e.preventDefault();
    e.stopPropagation();
    this.style.borderColor = 'var(--primary)';
    this.style.backgroundColor = 'rgba(102, 126, 234, 0.1)';
});

canvasContainer.addEventListener('dragleave', function(e) {
    e.preventDefault();
    e.stopPropagation();
    this.style.borderColor = '';
    this.style.backgroundColor = '';
});

canvasContainer.addEventListener('drop', function(e) {
    e.preventDefault();
    e.stopPropagation();
    this.style.borderColor = '';
    this.style.backgroundColor = '';
    
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type.startsWith('image/')) {
        const input = document.getElementById('imageInput');
        input.files = files;
        input.dispatchEvent(new Event('change'));
    }
});

// Initialize
createParticles();

// Add smooth scroll for sidebar
const sidebar = document.querySelector('.sidebar');
sidebar.addEventListener('wheel', function(e) {
    e.preventDefault();
    this.scrollTop += e.deltaY;
}, { passive: false });

// Tool Switching
function switchTool(tool) {
    currentTool = tool;
    
    // Update active tool button
    document.querySelectorAll('.tool-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-tool="${tool}"]`).classList.add('active');
    
    // Show/hide tool options
    document.getElementById('drawingOptions').style.display = tool === 'draw' ? 'block' : 'none';
    document.getElementById('textOptions').style.display = tool === 'text' ? 'block' : 'none';
    document.getElementById('cropOptions').style.display = tool === 'crop' ? 'block' : 'none';
    
    // Update canvas cursor
    if (tool === 'draw') {
        canvas.style.cursor = 'crosshair';
        if (drawingCanvas) drawingCanvas.classList.add('active');
    } else if (tool === 'crop') {
        canvas.style.cursor = 'crosshair';
        if (cropBox) removeCropBox();
    } else if (tool === 'text') {
        canvas.style.cursor = 'text';
    } else {
        canvas.style.cursor = 'default';
        if (drawingCanvas) drawingCanvas.classList.remove('active');
        if (cropBox) removeCropBox();
    }
}

// Tool Buttons
document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        switchTool(this.dataset.tool);
    });
});

// Initialize Drawing Canvas
function initDrawingCanvas() {
    if (drawingCanvas) return;
    
    drawingCanvas = document.createElement('canvas');
    drawingCanvas.id = 'drawingCanvas';
    drawingCanvas.width = canvas.width;
    drawingCanvas.height = canvas.height;
    
    const rect = canvas.getBoundingClientRect();
    const containerRect = canvas.parentElement.getBoundingClientRect();
    
    drawingCanvas.style.position = 'absolute';
    drawingCanvas.style.left = (rect.left - containerRect.left) + 'px';
    drawingCanvas.style.top = (rect.top - containerRect.top) + 'px';
    drawingCanvas.style.width = canvas.width + 'px';
    drawingCanvas.style.height = canvas.height + 'px';
    drawingCanvas.style.pointerEvents = 'none';
    
    drawingCtx = drawingCanvas.getContext('2d');
    drawingCtx.lineCap = 'round';
    drawingCtx.lineJoin = 'round';
    
    canvas.parentElement.appendChild(drawingCanvas);
}

// Drawing Functions
function startDrawing(e) {
    if (currentTool !== 'draw' || !originalImage) return;
    
    isDrawing = true;
    const rect = drawingCanvas.getBoundingClientRect();
    lastX = e.clientX - rect.left;
    lastY = e.clientY - rect.top;
}

function draw(e) {
    if (!isDrawing || currentTool !== 'draw') return;
    
    const rect = drawingCanvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    drawingCtx.strokeStyle = brushSettings.color;
    drawingCtx.lineWidth = brushSettings.size;
    drawingCtx.globalAlpha = brushSettings.opacity / 100;
    
    drawingCtx.beginPath();
    drawingCtx.moveTo(lastX, lastY);
    drawingCtx.lineTo(x, y);
    drawingCtx.stroke();
    
    lastX = x;
    lastY = y;
}

function stopDrawing() {
    isDrawing = false;
}

// Drawing Controls
document.getElementById('brushColor').addEventListener('input', function() {
    brushSettings.color = this.value;
});

document.getElementById('brushSize').addEventListener('input', function() {
    brushSettings.size = this.value;
    document.getElementById('brushSizeValue').textContent = `${this.value}px`;
});

document.getElementById('brushOpacity').addEventListener('input', function() {
    brushSettings.opacity = this.value;
    document.getElementById('brushOpacityValue').textContent = `${this.value}%`;
});

document.getElementById('clearDrawing').addEventListener('click', function() {
    if (drawingCanvas) {
        drawingCtx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
    }
});

// Crop Functions
function createCropBox(x, y) {
    removeCropBox();
    
    cropBox = document.createElement('div');
    cropBox.className = 'crop-overlay';
    cropBox.style.left = x + 'px';
    cropBox.style.top = y + 'px';
    cropBox.style.width = '100px';
    cropBox.style.height = '100px';
    
    // Create resize handles
    const handles = ['nw', 'ne', 'sw', 'se', 'n', 's', 'w', 'e'];
    handles.forEach(pos => {
        const handle = document.createElement('div');
        handle.className = `crop-handle ${pos}`;
        handle.dataset.handle = pos;
        cropBox.appendChild(handle);
    });
    
    canvas.parentElement.appendChild(cropBox);
    
    // Add event listeners
    cropBox.addEventListener('mousedown', startCropDrag);
    cropBox.querySelectorAll('.crop-handle').forEach(handle => {
        handle.addEventListener('mousedown', startCropResize);
    });
}

function removeCropBox() {
    if (cropBox) {
        cropBox.remove();
        cropBox = null;
    }
}

function startCropDrag(e) {
    if (e.target.classList.contains('crop-handle')) return;
    
    isDraggingCrop = true;
    const rect = cropBox.getBoundingClientRect();
    cropStartX = e.clientX - rect.left;
    cropStartY = e.clientY - rect.top;
    e.stopPropagation();
}

function startCropResize(e) {
    isResizingCrop = true;
    resizeHandle = e.target.dataset.handle;
    cropStartX = e.clientX;
    cropStartY = e.clientY;
    e.stopPropagation();
}

function updateCrop(e) {
    if (!cropBox) return;
    
    const canvasRect = canvas.getBoundingClientRect();
    
    if (isDraggingCrop) {
        let newLeft = e.clientX - canvasRect.left - cropStartX;
        let newTop = e.clientY - canvasRect.top - cropStartY;
        
        newLeft = Math.max(0, Math.min(newLeft, canvas.width - cropBox.offsetWidth));
        newTop = Math.max(0, Math.min(newTop, canvas.height - cropBox.offsetHeight));
        
        cropBox.style.left = newLeft + 'px';
        cropBox.style.top = newTop + 'px';
    } else if (isResizingCrop) {
        const deltaX = e.clientX - cropStartX;
        const deltaY = e.clientY - cropStartY;
        
        const rect = cropBox.getBoundingClientRect();
        let newWidth = rect.width;
        let newHeight = rect.height;
        let newLeft = parseFloat(cropBox.style.left);
        let newTop = parseFloat(cropBox.style.top);
        
        if (resizeHandle.includes('e')) newWidth += deltaX;
        if (resizeHandle.includes('w')) { newWidth -= deltaX; newLeft += deltaX; }
        if (resizeHandle.includes('s')) newHeight += deltaY;
        if (resizeHandle.includes('n')) { newHeight -= deltaY; newTop += deltaY; }
        
        newWidth = Math.max(50, Math.min(newWidth, canvas.width - newLeft));
        newHeight = Math.max(50, Math.min(newHeight, canvas.height - newTop));
        
        cropBox.style.width = newWidth + 'px';
        cropBox.style.height = newHeight + 'px';
        cropBox.style.left = newLeft + 'px';
        cropBox.style.top = newTop + 'px';
        
        cropStartX = e.clientX;
        cropStartY = e.clientY;
    }
}

function stopCrop() {
    isDraggingCrop = false;
    isResizingCrop = false;
}

// Apply Crop
document.getElementById('applyCrop').addEventListener('click', function() {
    if (!cropBox || !originalImage) return;
    
    const cropX = parseFloat(cropBox.style.left);
    const cropY = parseFloat(cropBox.style.top);
    const cropWidth = cropBox.offsetWidth;
    const cropHeight = cropBox.offsetHeight;
    
    // Create new cropped canvas
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = cropWidth;
    tempCanvas.height = cropHeight;
    const tempCtx = tempCanvas.getContext('2d');
    
    // Draw current canvas state to temp
    tempCtx.drawImage(canvas, cropX, cropY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
    
    // Update main canvas
    canvas.width = cropWidth;
    canvas.height = cropHeight;
    ctx.drawImage(tempCanvas, 0, 0);
    
    // Update drawing canvas if exists
    if (drawingCanvas) {
        const tempDrawing = document.createElement('canvas');
        tempDrawing.width = cropWidth;
        tempDrawing.height = cropHeight;
        const tempDrawCtx = tempDrawing.getContext('2d');
        tempDrawCtx.drawImage(drawingCanvas, cropX, cropY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
        
        drawingCanvas.width = cropWidth;
        drawingCanvas.height = cropHeight;
        drawingCtx.drawImage(tempDrawing, 0, 0);
    }
    
    removeCropBox();
    switchTool('move');
});

// Cancel Crop
document.getElementById('cancelCrop').addEventListener('click', function() {
    removeCropBox();
    switchTool('move');
});

// Text Functions
document.getElementById('fontSize').addEventListener('input', function() {
    textSettings.size = this.value;
    document.getElementById('fontSizeValue').textContent = `${this.value}px`;
});

document.getElementById('textColor').addEventListener('input', function() {
    textSettings.color = this.value;
});

document.getElementById('fontFamily').addEventListener('change', function() {
    textSettings.font = this.value;
});

document.getElementById('textInput').addEventListener('input', function() {
    textSettings.text = this.value;
});

document.getElementById('addTextBtn').addEventListener('click', function() {
    const text = document.getElementById('textInput').value;
    if (!text || !originalImage) return;
    
    const textEl = document.createElement('div');
    textEl.className = 'text-element';
    textEl.textContent = text;
    textEl.style.color = textSettings.color;
    textEl.style.fontSize = textSettings.size + 'px';
    textEl.style.fontFamily = textSettings.font;
    textEl.style.left = '50px';
    textEl.style.top = '50px';
    
    const deleteBtn = document.createElement('div');
    deleteBtn.className = 'text-delete';
    deleteBtn.textContent = '×';
    deleteBtn.onclick = () => {
        textEl.remove();
        textElements = textElements.filter(t => t !== textEl);
    };
    
    textEl.appendChild(deleteBtn);
    canvas.parentElement.appendChild(textEl);
    textElements.push(textEl);
    
    // Make draggable
    let isDragging = false;
    let startX, startY;
    
    textEl.addEventListener('mousedown', function(e) {
        if (e.target === deleteBtn) return;
        isDragging = true;
        const rect = textEl.getBoundingClientRect();
        startX = e.clientX - rect.left;
        startY = e.clientY - rect.top;
        textEl.classList.add('selected');
    });
    
    document.addEventListener('mousemove', function(e) {
        if (!isDragging) return;
        const canvasRect = canvas.getBoundingClientRect();
        let newLeft = e.clientX - canvasRect.left - startX;
        let newTop = e.clientY - canvasRect.top - startY;
        textEl.style.left = newLeft + 'px';
        textEl.style.top = newTop + 'px';
    });
    
    document.addEventListener('mouseup', function() {
        isDragging = false;
        textEl.classList.remove('selected');
    });
    
    document.getElementById('textInput').value = '';
});

// Canvas Event Listeners
canvas.addEventListener('mousedown', function(e) {
    if (currentTool === 'crop' && originalImage) {
        const rect = canvas.getBoundingClientRect();
        cropStartX = e.clientX - rect.left;
        cropStartY = e.clientY - rect.top;
        createCropBox(cropStartX, cropStartY);
    }
});

// Drawing canvas events will be added dynamically
document.addEventListener('mousedown', function(e) {
    if (drawingCanvas && currentTool === 'draw' && e.target === drawingCanvas) {
        startDrawing(e);
    }
});

document.addEventListener('mousemove', function(e) {
    if (drawingCanvas && currentTool === 'draw') {
        draw(e);
    }
});

document.addEventListener('mouseup', function() {
    if (currentTool === 'draw') {
        stopDrawing();
    }
});

document.addEventListener('mousemove', updateCrop);
document.addEventListener('mouseup', stopCrop);

// Export Format
document.getElementById('exportFormat').addEventListener('change', function() {
    const qualityControl = document.getElementById('qualityControl');
    if (this.value === 'png') {
        qualityControl.style.display = 'none';
    } else {
        qualityControl.style.display = 'block';
    }
});

document.getElementById('quality').addEventListener('input', function() {
    document.getElementById('qualityValue').textContent = `${this.value}%`;
});

console.log('🎨 PixelCraft Image Editor - Ready!');
console.log('💡 Shortcuts:');
console.log('  Ctrl/Cmd + S - Download');
console.log('  Ctrl/Cmd + R - Reset');
console.log('  Arrow Left/Right - Rotate');
console.log('  Drag & Drop - Upload image');