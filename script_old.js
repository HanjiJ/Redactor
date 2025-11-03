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

// Sticker/Emoji Variables
let stickers = [];
const emojiList = ['😀', '😂', '😍', '🥳', '😎', '🔥', '⭐', '❤️', '👍', '🎉', '🌈', '🦄', '🍕', '🎨', '🎭', '🎪', '🚀', '💎', '🌟', '✨'];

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
    document.getElementById('stickerOptions').style.display = tool === 'sticker' ? 'block' : 'none';
    document.getElementById('shapeOptions').style.display = tool === 'shape' ? 'block' : 'none';
    
    // Update canvas cursor
    if (tool === 'draw') {
        canvas.style.cursor = 'crosshair';
        if (drawingCanvas) drawingCanvas.classList.add('active');
    } else if (tool === 'crop') {
        canvas.style.cursor = 'crosshair';
        if (cropBox) removeCropBox();
    } else if (tool === 'text') {
        canvas.style.cursor = 'text';
    } else if (tool === 'shape') {
        canvas.style.cursor = 'crosshair';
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
    
    canvas.parentElement.style.position = 'relative';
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
    
    const containerRect = canvas.parentElement.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const offsetX = canvasRect.left - containerRect.left;
    const offsetY = canvasRect.top - containerRect.top;
    
    if (isDraggingCrop) {
        let newLeft = e.clientX - containerRect.left - cropStartX;
        let newTop = e.clientY - containerRect.top - cropStartY;
        
        newLeft = Math.max(offsetX, Math.min(newLeft, offsetX + canvas.width - cropBox.offsetWidth));
        newTop = Math.max(offsetY, Math.min(newTop, offsetY + canvas.height - cropBox.offsetHeight));
        
        cropBox.style.left = newLeft + 'px';
        cropBox.style.top = newTop + 'px';
    } else if (isResizingCrop) {
        const deltaX = e.clientX - cropStartX;
        const deltaY = e.clientY - cropStartY;
        
        let newWidth = cropBox.offsetWidth;
        let newHeight = cropBox.offsetHeight;
        let newLeft = parseFloat(cropBox.style.left);
        let newTop = parseFloat(cropBox.style.top);
        
        if (resizeHandle.includes('e')) newWidth += deltaX;
        if (resizeHandle.includes('w')) { newWidth -= deltaX; newLeft += deltaX; }
        if (resizeHandle.includes('s')) newHeight += deltaY;
        if (resizeHandle.includes('n')) { newHeight -= deltaY; newTop += deltaY; }
        
        newWidth = Math.max(50, newWidth);
        newHeight = Math.max(50, newHeight);
        newLeft = Math.max(offsetX, newLeft);
        newTop = Math.max(offsetY, newTop);
        
        if (newLeft + newWidth > offsetX + canvas.width) {
            if (resizeHandle.includes('w')) {
                newLeft = offsetX + canvas.width - newWidth;
            } else {
                newWidth = offsetX + canvas.width - newLeft;
            }
        }
        if (newTop + newHeight > offsetY + canvas.height) {
            if (resizeHandle.includes('n')) {
                newTop = offsetY + canvas.height - newHeight;
            } else {
                newHeight = offsetY + canvas.height - newTop;
            }
        }
        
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
    
    const containerRect = canvas.parentElement.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const offsetX = canvasRect.left - containerRect.left;
    const offsetY = canvasRect.top - containerRect.top;
    
    const cropX = parseFloat(cropBox.style.left) - offsetX;
    const cropY = parseFloat(cropBox.style.top) - offsetY;
    const cropWidth = cropBox.offsetWidth;
    const cropHeight = cropBox.offsetHeight;
    
    // Create new cropped canvas
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = cropWidth;
    tempCanvas.height = cropHeight;
    const tempCtx = tempCanvas.getContext('2d');
    
    // Draw current canvas state to temp
    tempCtx.drawImage(canvas, cropX, cropY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
    
    // Create new image from cropped canvas
    const croppedImage = new Image();
    croppedImage.onload = function() {
        originalImage = croppedImage;
        canvas.width = cropWidth;
        canvas.height = cropHeight;
        
        // Update drawing canvas if exists
        if (drawingCanvas) {
            const tempDrawing = document.createElement('canvas');
            tempDrawing.width = cropWidth;
            tempDrawing.height = cropHeight;
            const tempDrawCtx = tempDrawing.getContext('2d');
            tempDrawCtx.drawImage(drawingCanvas, cropX, cropY, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
            
            drawingCanvas.width = cropWidth;
            drawingCanvas.height = cropHeight;
            drawingCtx.clearRect(0, 0, cropWidth, cropHeight);
            drawingCtx.drawImage(tempDrawing, 0, 0);
        }
        
        removeCropBox();
        switchTool('move');
        applyFilters();
    };
    croppedImage.src = tempCanvas.toDataURL();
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

// Canvas Event Listeners for Crop
let isCropping = false;
let cropInitX = 0;
let cropInitY = 0;

// Unified Canvas Event Handlers
canvas.addEventListener('mousedown', function(e) {
    if (currentTool === 'crop' && originalImage && !cropBox) {
        isCropping = true;
        const rect = canvas.getBoundingClientRect();
        const containerRect = canvas.parentElement.getBoundingClientRect();
        cropInitX = e.clientX - rect.left;
        cropInitY = e.clientY - rect.top;
        const offsetX = rect.left - containerRect.left;
        const offsetY = rect.top - containerRect.top;
        createCropBox(cropInitX + offsetX, cropInitY + offsetY);
        cropBox.style.width = '0px';
        cropBox.style.height = '0px';
    } else if (currentTool === 'shape') {
        startDrawingShape(e);
    }
});

canvas.addEventListener('mousemove', function(e) {
    if (isCropping && cropBox) {
        const rect = canvas.getBoundingClientRect();
        const containerRect = canvas.parentElement.getBoundingClientRect();
        const offsetX = rect.left - containerRect.left;
        const offsetY = rect.top - containerRect.top;
        const currentX = e.clientX - rect.left;
        const currentY = e.clientY - rect.top;
        
        const width = Math.abs(currentX - cropInitX);
        const height = Math.abs(currentY - cropInitY);
        const left = Math.min(cropInitX, currentX) + offsetX;
        const top = Math.min(cropInitY, currentY) + offsetY;
        
        cropBox.style.left = Math.max(offsetX, left) + 'px';
        cropBox.style.top = Math.max(offsetY, top) + 'px';
        cropBox.style.width = Math.min(width, canvas.width - (left - offsetX)) + 'px';
        cropBox.style.height = Math.min(height, canvas.height - (top - offsetY)) + 'px';
    } else if (currentTool === 'shape') {
        drawShape(e);
    }
});

canvas.addEventListener('mouseup', function() {
    isCropping = false;
    if (currentTool === 'shape') {
        stopDrawingShape();
    }
});

// Drawing canvas events
document.addEventListener('mousedown', function(e) {
    if (drawingCanvas && currentTool === 'draw') {
        const rect = drawingCanvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // Check if click is within drawing canvas bounds
        if (x >= 0 && x <= drawingCanvas.width && y >= 0 && y <= drawingCanvas.height) {
            startDrawing(e);
        }
    }
});

document.addEventListener('mousemove', function(e) {
    if (currentTool === 'draw') {
        draw(e);
    } else {
        updateCrop(e);
    }
});

document.addEventListener('mouseup', function() {
    if (currentTool === 'draw') {
        stopDrawing();
    }
    stopCrop();
});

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

// Initialize Stickers Grid
function initStickers() {
    const stickersGrid = document.getElementById('stickersGrid');
    emojiList.forEach(emoji => {
        const btn = document.createElement('button');
        btn.className = 'sticker-btn';
        btn.textContent = emoji;
        btn.onclick = () => addSticker(emoji);
        stickersGrid.appendChild(btn);
    });
}

// Add Sticker
function addSticker(emoji) {
    if (!originalImage) return;
    
    const containerRect = canvas.parentElement.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const offsetX = canvasRect.left - containerRect.left;
    const offsetY = canvasRect.top - containerRect.top;
    
    const stickerEl = document.createElement('div');
    stickerEl.className = 'sticker-element';
    stickerEl.textContent = emoji;
    stickerEl.style.fontSize = '60px';
    stickerEl.style.left = (offsetX + canvas.width / 2) + 'px';
    stickerEl.style.top = (offsetY + canvas.height / 2) + 'px';
    stickerEl.style.transform = 'translate(-50%, -50%)';
    
    const deleteBtn = document.createElement('div');
    deleteBtn.className = 'text-delete';
    deleteBtn.textContent = '×';
    deleteBtn.onclick = () => {
        stickerEl.remove();
        stickers = stickers.filter(s => s !== stickerEl);
    };
    
    const resizeBtn = document.createElement('div');
    resizeBtn.className = 'text-delete';
    resizeBtn.textContent = '⤢';
    resizeBtn.style.right = 'auto';
    resizeBtn.style.left = '-10px';
    resizeBtn.style.background = 'linear-gradient(135deg, #17a2b8, #138496)';
    
    stickerEl.appendChild(deleteBtn);
    stickerEl.appendChild(resizeBtn);
    canvas.parentElement.appendChild(stickerEl);
    stickers.push(stickerEl);
    
    // Make draggable
    let isDragging = false;
    let startX, startY;
    
    stickerEl.addEventListener('mousedown', function(e) {
        if (e.target === deleteBtn || e.target === resizeBtn) return;
        isDragging = true;
        const rect = stickerEl.getBoundingClientRect();
        startX = e.clientX - rect.left;
        startY = e.clientY - rect.top;
        stickerEl.style.zIndex = '1000';
        e.stopPropagation();
    });
    
    document.addEventListener('mousemove', function(e) {
        if (!isDragging) return;
        const containerRect = canvas.parentElement.getBoundingClientRect();
        let newLeft = e.clientX - containerRect.left - startX;
        let newTop = e.clientY - containerRect.top - startY;
        stickerEl.style.left = newLeft + 'px';
        stickerEl.style.top = newTop + 'px';
        stickerEl.style.transform = 'none';
    });
    
    document.addEventListener('mouseup', function() {
        if (isDragging) {
            isDragging = false;
            stickerEl.style.zIndex = '';
        }
    });
    
    // Resize
    let isResizing = false;
    let startSize = 60;
    
    resizeBtn.addEventListener('mousedown', function(e) {
        isResizing = true;
        startSize = parseFloat(stickerEl.style.fontSize);
        startX = e.clientX;
        e.stopPropagation();
    });
    
    document.addEventListener('mousemove', function(e) {
        if (!isResizing) return;
        const delta = e.clientX - startX;
        const newSize = Math.max(20, Math.min(200, startSize + delta));
        stickerEl.style.fontSize = newSize + 'px';
    });
    
    document.addEventListener('mouseup', function() {
        if (isResizing) {
            isResizing = false;
        }
    });
    
    // Animation on add
    stickerEl.style.transform = 'translate(-50%, -50%) scale(0)';
    setTimeout(() => {
        stickerEl.style.transform = 'translate(-50%, -50%) scale(1)';
    }, 10);
}

// Shape Variables
let shapes = [];
let isDrawingShape = false;
let shapeStartX = 0;
let shapeStartY = 0;
let currentShape = null;
let shapeType = 'rectangle';
let shapeColor = '#ff0000';
let shapeFilled = false;

// Shape Controls
document.querySelectorAll('.shape-type-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        document.querySelectorAll('.shape-type-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        shapeType = this.dataset.shape;
    });
});

document.getElementById('shapeColor').addEventListener('input', function() {
    shapeColor = this.value;
});

document.getElementById('shapeFilled').addEventListener('change', function() {
    shapeFilled = this.checked;
});

// Shape Drawing Functions
function startDrawingShape(e) {
    if (currentTool !== 'shape' || !originalImage) return;
    
    isDrawingShape = true;
    const rect = canvas.getBoundingClientRect();
    const containerRect = canvas.parentElement.getBoundingClientRect();
    const offsetX = rect.left - containerRect.left;
    const offsetY = rect.top - containerRect.top;
    
    shapeStartX = e.clientX - rect.left;
    shapeStartY = e.clientY - rect.top;
    
    currentShape = document.createElement('div');
    currentShape.className = 'shape-element';
    currentShape.style.border = `3px solid ${shapeColor}`;
    currentShape.style.background = shapeFilled ? shapeColor : 'transparent';
    currentShape.style.pointerEvents = 'none';
    
    if (shapeType === 'circle') {
        currentShape.style.borderRadius = '50%';
    }
    
    currentShape.style.left = (offsetX + shapeStartX) + 'px';
    currentShape.style.top = (offsetY + shapeStartY) + 'px';
    
    canvas.parentElement.appendChild(currentShape);
}

function drawShape(e) {
    if (!isDrawingShape || !currentShape) return;
    
    const rect = canvas.getBoundingClientRect();
    const containerRect = canvas.parentElement.getBoundingClientRect();
    const offsetX = rect.left - containerRect.left;
    const offsetY = rect.top - containerRect.top;
    
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;
    
    const width = Math.abs(currentX - shapeStartX);
    const height = Math.abs(currentY - shapeStartY);
    const left = Math.min(shapeStartX, currentX) + offsetX;
    const top = Math.min(shapeStartY, currentY) + offsetY;
    
    currentShape.style.left = left + 'px';
    currentShape.style.top = top + 'px';
    currentShape.style.width = width + 'px';
    currentShape.style.height = height + 'px';
}

function stopDrawingShape() {
    if (isDrawingShape && currentShape) {
        currentShape.style.pointerEvents = 'all';
        shapes.push(currentShape);
        
        const deleteBtn = document.createElement('div');
        deleteBtn.className = 'text-delete';
        deleteBtn.textContent = '×';
        deleteBtn.onclick = () => {
            currentShape.remove();
            shapes = shapes.filter(s => s !== currentShape);
        };
        currentShape.appendChild(deleteBtn);
    }
    isDrawingShape = false;
    currentShape = null;
}

// Shape event handlers are now in unified canvas events above

// Special Effects
document.getElementById('pixelateBtn').addEventListener('click', function() {
    if (!originalImage) return;
    
    const tempCanvas = document.createElement('canvas');
    const tempCtx = tempCanvas.getContext('2d');
    
    const pixelSize = 10;
    tempCanvas.width = Math.floor(canvas.width / pixelSize);
    tempCanvas.height = Math.floor(canvas.height / pixelSize);
    
    tempCtx.drawImage(canvas, 0, 0, tempCanvas.width, tempCanvas.height);
    
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    
    // Update originalImage
    const newImg = new Image();
    newImg.onload = function() {
        originalImage = newImg;
    };
    newImg.src = canvas.toDataURL();
});

document.getElementById('glitchBtn').addEventListener('click', function() {
    if (!originalImage) return;
    
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // RGB shift effect
    for (let i = 0; i < data.length; i += 4) {
        const shift = Math.random() * 20 - 10;
        const index = i + shift * 4;
        
        if (index >= 0 && index < data.length) {
            data[i] = data[index]; // Red
            data[i + 2] = data[Math.min(data.length - 1, i + shift * 8)]; // Blue
        }
    }
    
    // Random horizontal lines
    for (let y = 0; y < canvas.height; y += Math.floor(Math.random() * 20) + 5) {
        const lineHeight = Math.floor(Math.random() * 3) + 1;
        for (let ly = y; ly < Math.min(y + lineHeight, canvas.height); ly++) {
            for (let x = 0; x < canvas.width; x++) {
                const i = (ly * canvas.width + x) * 4;
                const shift = Math.floor(Math.random() * 40) - 20;
                const si = (ly * canvas.width + Math.max(0, Math.min(canvas.width - 1, x + shift))) * 4;
                
                data[i] = data[si];
                data[i + 1] = data[si + 1];
                data[i + 2] = data[si + 2];
            }
        }
    }
    
    ctx.putImageData(imageData, 0, 0);
    
    // Update originalImage
    const newImg = new Image();
    newImg.onload = function() {
        originalImage = newImg;
    };
    newImg.src = canvas.toDataURL();
});

// Update Download to include all elements
const originalDownload = document.getElementById('downloadBtn').onclick;
document.getElementById('downloadBtn').onclick = function() {
    if (!originalImage) return;
    
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const exportCtx = exportCanvas.getContext('2d');
    
    const containerRect = canvas.parentElement.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    const offsetX = canvasRect.left - containerRect.left;
    const offsetY = canvasRect.top - containerRect.top;
    
    // Draw main canvas
    exportCtx.drawImage(canvas, 0, 0);
    
    // Draw drawing layer
    if (drawingCanvas) {
        exportCtx.drawImage(drawingCanvas, 0, 0);
    }
    
    // Draw shapes
    shapes.forEach(shapeEl => {
        const x = parseFloat(shapeEl.style.left) - offsetX;
        const y = parseFloat(shapeEl.style.top) - offsetY;
        const width = shapeEl.offsetWidth;
        const height = shapeEl.offsetHeight;
        const color = shapeEl.style.border.match(/rgb\([^)]+\)|#[0-9a-f]{6}/i)?.[0] || shapeColor;
        const filled = shapeEl.style.background !== 'transparent';
        const isCircle = shapeEl.style.borderRadius === '50%';
        
        exportCtx.strokeStyle = color;
        exportCtx.fillStyle = color;
        exportCtx.lineWidth = 3;
        
        if (isCircle) {
            exportCtx.beginPath();
            exportCtx.arc(x + width/2, y + height/2, width/2, 0, Math.PI * 2);
            if (filled) exportCtx.fill();
            exportCtx.stroke();
        } else {
            if (filled) {
                exportCtx.fillRect(x, y, width, height);
            }
            exportCtx.strokeRect(x, y, width, height);
        }
    });
    
    // Draw text elements
    textElements.forEach(textEl => {
        const text = textEl.childNodes[0].textContent;
        const x = parseFloat(textEl.style.left) - offsetX;
        const y = parseFloat(textEl.style.top) - offsetY;
        const fontSize = parseFloat(textEl.style.fontSize);
        const fontFamily = textEl.style.fontFamily || 'Arial';
        const color = textEl.style.color;
        
        exportCtx.font = `${fontSize}px ${fontFamily}`;
        exportCtx.fillStyle = color;
        exportCtx.fillText(text, x, y + fontSize);
    });
    
    // Draw stickers
    stickers.forEach(stickerEl => {
        const emoji = stickerEl.childNodes[0].textContent;
        const x = parseFloat(stickerEl.style.left) - offsetX;
        const y = parseFloat(stickerEl.style.top) - offsetY;
        const fontSize = parseFloat(stickerEl.style.fontSize);
        const transform = stickerEl.style.transform;
        
        exportCtx.font = `${fontSize}px Arial`;
        exportCtx.textAlign = 'center';
        exportCtx.textBaseline = 'middle';
        
        if (transform.includes('translate(-50%, -50%)')) {
            exportCtx.fillText(emoji, x, y);
        } else {
            exportCtx.fillText(emoji, x + fontSize/2, y + fontSize/2);
        }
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
};

// Update Reset to clear all elements
const originalReset = document.getElementById('resetBtn').onclick;
document.getElementById('resetBtn').onclick = function() {
    if (!originalImage) return;
    
    resetFilters();
    resetTransformations();
    
    if (drawingCanvas) {
        drawingCtx.clearRect(0, 0, drawingCanvas.width, drawingCanvas.height);
    }
    
    textElements.forEach(el => el.remove());
    textElements = [];
    
    stickers.forEach(el => el.remove());
    stickers = [];
    
    shapes.forEach(el => el.remove());
    shapes = [];
    
    removeCropBox();
    switchTool('move');
    
    const img = new Image();
    img.onload = function() {
        originalImage = img;
        applyFilters();
    };
    img.src = originalImage.src;
};

// Initialize everything
initStickers();

console.log('🎨 PixelCraft Image Editor - Ready!');
console.log('💡 Shortcuts:');
console.log('  Ctrl/Cmd + S - Download');
console.log('  Ctrl/Cmd + R - Reset');
console.log('  Arrow Left/Right - Rotate');
console.log('  Drag & Drop - Upload image');
console.log('✨ New Features:');
console.log('  - Stickers & Emojis');
console.log('  - Shape Drawing');
console.log('  - Pixelate & Glitch Effects');
