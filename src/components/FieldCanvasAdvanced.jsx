import React, { useRef, useEffect, useState, useCallback } from 'react'
import { Stage, Layer, Group, Image as KonvaImage, Circle, Rect, Line, Arrow, Text, Transformer } from 'react-konva'
import { exportCanvasAsPNG, exportCanvasAsPDF } from '../utils/exportImage'
import { getImageIndexByRotation, getNextRotationAngle } from '../utils/rotationUtils'
import MultiViewCharacter from './MultiViewCharacter'

import './FieldCanvas.css'

export const FIELD_DIMENSIONS = {
  full: { width: 105, height: 68 },
  half: { width: 105, height: 34 },
  penalty: { width: 40, height: 16.5 },
  '11meter': { width: 40, height: 25 }
}

// We'll use CSS gradient for grass field background for now
// --- Geometry Helpers ---
// We'll use CSS gradient for grass field background for now
// 3D models available but better to keep the canvas 2D
const GRASS_TEXTURE = null // Will use CSS gradient
const FIELD_BG_MAP = {
  full: '/designerfiles/fields/full.jpg',
  half: '/designerfiles/fields/half.jpg',
  penalty: '/designerfiles/fields/16er.jpg'
}
const getDistance = (p1, p2) => Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
const getAngle = (p1, p2) => Math.atan2(p2.y - p1.y, p2.x - p1.x);

// Reverse-engineered from designer.min.js "makeWavePoints"
const getWavePoints = (p1, p2, freqParam, ampParam, stepSize) => {
  const dist = getDistance(p1, p2);
  const angle = getAngle(p1, p2);
  const points = [];

  // Constants from original code
  // Ripples: freq=10, amp=50, step=10 (Effective Amp ~25)
  // Zigzag: freq=30, amp=60, step=30 (Effective Amp ~30)

  const effectiveAmp = ampParam * 0.5; // Based on ternary in original (!flag ? 0.5 : -0.5)
  // Original: _0x522bed = Math.PI * freqParam
  // Formula: sin(currentDist / 600 * (PI * freqParam)) * effectiveAmp
  // 600 (0x258) is a constant in the original code

  // Note: The original loop goes along distance.
  for (let currentDist = 0; currentDist <= dist; currentDist += stepSize) {
    const offset = Math.sin(currentDist / 600 * (Math.PI * freqParam)) * effectiveAmp;

    // Calculate point: Line pos + Perpendicular offset
    const x = p1.x + Math.cos(angle) * currentDist + Math.cos(angle - Math.PI / 2) * offset;
    const y = p1.y + Math.sin(angle) * currentDist + Math.sin(angle - Math.PI / 2) * offset;

    points.push(x, y);
  }

  // Ensure we hit the exact end point?
  // Original loop condition is <= dist. If step doesn't land exactly, it stops before.
  // We should add the final point if significantly far?
  // The original code seems to rely on the loop coverage. Let's strictly follow it.

  return points;
};

const getZigZagPoints = (p1, p2) => {
  // Zigzag: freq=30, amp=60, step=30
  return getWavePoints(p1, p2, 30, 60, 30);
};

const getWavyPoints = (p1, p2) => {
  // Ripples: freq=10, amp=50, step=10
  return getWavePoints(p1, p2, 10, 50, 10);
};

const getArcPoints = (p1, p2) => {
  // For Konva Line with tension=0.5, we need 3 points: Start, Mid (Peak), End.
  // Calculating Midpoint with offset (Arc Peak)
  const midX = (p1.x + p2.x) / 2;
  const midY = (p1.y + p2.y) / 2;
  const angle = getAngle(p1, p2);
  const dist = getDistance(p1, p2);
  const amp = dist * 0.2; // Curve depth

  // Peak point
  const peakX = midX + Math.cos(angle - Math.PI / 2) * amp;
  const peakY = midY + Math.sin(angle - Math.PI / 2) * amp;

  return [p1.x, p1.y, peakX, peakY, p2.x, p2.y];
};

const URLImage = ({ src, ...props }) => {
  const [image, setImage] = useState(null)

  useEffect(() => {
    if (!src) return

    const img = new Image()
    img.onload = () => setImage(img)
    img.onerror = (err) => console.error('Failed to load image:', src, err)
    img.src = src


    return () => {
      img.onload = null
      img.onerror = null
    }
  }, [src])

  return <KonvaImage image={image} {...props} />
}


function FieldCanvasAdvanced({
  fieldType,
  fieldPerspective,
  activeTool: selectedTool, // Alias activeTool prop to selectedTool
  selectedColor = '#000000',
  elements,
  onElementAdd,
  onElementUpdate,
  onElementDelete,
  goalkeeperPose = 'normal',
  selectedElementId = null,
  onSelectElement
}) {
  const stageRef = useRef(null)
  const transformerRef = useRef(null)
  const nodeRefs = useRef({})
  // const [selectedElementId, setSelectedElementId] = useState(null) // Lifted to App
  const [elementIdCounter, setElementIdCounter] = useState(1)
  const [isDragOver, setIsDragOver] = useState(false)
  const [textInput, setTextInput] = useState(null) // { x, y, value }

  // Drawing state
  const [isDrawing, setIsDrawing] = useState(false)
  const [currentShape, setCurrentShape] = useState(null)
  const [drawingPoints, setDrawingPoints] = useState([])
  const [drawingStage, setDrawingStage] = useState(0) // 0: Idle, 1: Placing End, 2: Placing Control (Arc)
  const drawingLineRef = useRef(null)

  // Determine image path based on type and perspective
  let imageKey = ''
  // Standardize default
  const type = fieldType || 'full'
  const perspective = fieldPerspective || 'straight'

  // Map internal types to file prefixes
  const filePrefixMap = {
    'full': 'full',
    'half': 'half',
    'penalty': '16er',
    '11meter': '11er'
  }

  const prefix = filePrefixMap[type] || 'full'
  const suffix = perspective === 'perspective' ? '-pers' : ''
  const imagePath = `/designerfiles/fields/${prefix}${suffix}.jpg`

  // Load field background image dynamically with custom hook
  const [stadiumImage, setStadiumImage] = useState(null)
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    setStatus('loading')
    const img = new Image()
    img.onload = () => {
      setStadiumImage(img)
      setStatus('loaded')
    }
    img.onerror = () => {
      console.error('Failed to load stadium image:', imagePath)
      setStatus('failed')
    }
    img.src = imagePath

    return () => {
      img.onload = null
      img.onerror = null
    }
  }, [imagePath])

  // Debug logging
  useEffect(() => {
    console.log(`Loading field: ${imagePath} (${status})`)
  }, [imagePath, status])


  // Debug: Log image loading status
  useEffect(() => {
    if (stadiumImage) {
      console.log('✅ Stadium image loaded:', stadiumImage)
    } else {
      console.log('⏳ Stadium image loading...')
    }
  }, [stadiumImage])

  // Scale factor for canvas - responsive auto-scaling
  const [scale, setScale] = useState(5)

  useEffect(() => {
    const handleResize = () => {
      // Target container is window width minus Left Toolbar (64px) and Right Sidebar (320px)
      const toolbarWidth = 64
      const sidebarWidth = 320
      // Maximize width with buffer
      const availableWidth = window.innerWidth - toolbarWidth - sidebarWidth
      // Maximize height (Top Nav is 64px)
      const availableHeight = window.innerHeight - 64

      const baseWidth = FIELD_DIMENSIONS[fieldType].width
      const baseHeight = FIELD_DIMENSIONS[fieldType].height

      const scaleX = availableWidth / baseWidth
      const scaleY = availableHeight / baseHeight

      // Fit with 5% margin to "move it back"
      const newScale = Math.min(scaleX, scaleY) * 0.95
      setScale(newScale)
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [fieldType])

  const canvasWidth = FIELD_DIMENSIONS[fieldType].width * scale
  const canvasHeight = FIELD_DIMENSIONS[fieldType].height * scale

  // Update counter when elements change
  useEffect(() => {
    if (elements.length > 0) {
      const maxId = Math.max(...elements.map(el => el.id || 0))
      setElementIdCounter(prev => Math.max(prev, maxId + 1))
    }
  }, [elements])

  // Export handlers
  useEffect(() => {
    const handleExportPNG = (event) => {
      if (!stageRef.current) return
      const sessionDetails = event.detail?.sessionDetails
      exportCanvasAsPNG(stageRef.current, 'goalkeeper-training.png', sessionDetails)
    }

    const handleExportPDF = async (event) => {
      if (!stageRef.current) return
      const exerciseName = event.detail?.exerciseName || 'تمرين جديد'
      const sessionDetails = event.detail?.sessionDetails
      await exportCanvasAsPDF(stageRef.current, exerciseName, sessionDetails)
    }

    window.addEventListener('exportPNG', handleExportPNG)
    window.addEventListener('exportPDF', handleExportPDF)

    return () => {
      window.removeEventListener('exportPNG', handleExportPNG)
      window.removeEventListener('exportPDF', handleExportPDF)
    }
  }, [])

  // Update transformer when selection changes
  useEffect(() => {
    if (transformerRef.current && selectedElementId) {
      const selectedNode = nodeRefs.current[selectedElementId]
      if (selectedNode) {
        transformerRef.current.nodes([selectedNode])
        transformerRef.current.getLayer().batchDraw()
      } else {
        transformerRef.current.nodes([])
      }
    } else if (transformerRef.current && !selectedElementId) {
      transformerRef.current.nodes([])
    }
  }, [selectedElementId])

  /**
   * Handle mouse down - start drawing or select element
   */
  const handleMouseDown = useCallback((e) => {
    const stage = e.target.getStage()
    const point = stage.getPointerPosition()

    // If clicking on transformer or existing element, don't start drawing
    // UNLESS we are in "Stamp Mode" (selectedTool is an asset object)
    const isStampMode = typeof selectedTool === 'object' && selectedTool.type

    if (e.target !== stage && !isStampMode) {
      if (selectedTool === 'select') {
        // Select element
        const clickedOnElement = e.target.findAncestor('Group') || e.target
        if (clickedOnElement.attrs.id) {
          onSelectElement(clickedOnElement.attrs.id)
        }
        return // Only return if we are in select mode and handled a click
      }

      if (selectedTool === 'delete') {
        // Delete element
        // Check if we clicked on the Transformer (resize handles)
        if ((e.target.getClassName() === 'Transformer') || (e.target.getParent() && e.target.getParent().getClassName() === 'Transformer')) {
          if (selectedElementId) {
            onElementDelete(selectedElementId);
            onSelectElement(null);
          }
          return;
        }

        const clickedOnElement = e.target.findAncestor('Group') || e.target;
        if (clickedOnElement.attrs.id) {
          onElementDelete(parseInt(clickedOnElement.attrs.id));
          onSelectElement(null); // Deselect
        }
        return;
      }

      // If we are drawing, we want to fall through to the drawing logic
      // UNLESS we clicked a control point or something? 
      // Actually, drawing usually starts anywhere. 
      // But if we click an existing element with a Pen, do we want to select it?
      // Usually drawing tools override selection.
      // So we just remove the unconditional return for non-select tools.
    }

    // Deselect if clicking on empty stage
    if (e.target === stage && selectedTool === 'select') {
      onSelectElement(null)
    }

    // Asset Stamping (Click to add)
    if (isStampMode) {
      const newElement = {
        id: elementIdCounter,
        type: selectedTool.type || 'image',
        x: point.x,
        y: point.y,
        rotation: 0,
        scaleX: 1,
        scaleY: 1,
        width: selectedTool.width || 50,
        height: selectedTool.height || 50,
        src: selectedTool.src,
        thumb: selectedTool.thumb,
        category: selectedTool.category
      }

      // Add type-specific properties (similar to drop)
      if (selectedTool.type === 'goalkeeper' || selectedTool.category === 'goalkeeper') {
        Object.assign(newElement, {
          width: 35, // Adjusted for ratio ~0.38
          height: 90,
          isMultiView: selectedTool.isMultiView || false,
          activeView: 0,
          angleImages: selectedTool.angleImages || []
        });
      }

      else if (selectedTool.type === 'player' || selectedTool.category === 'gegner') {
        Object.assign(newElement, {
          width: 32, // Adjusted for ratio ~0.35
          height: 90,
          isMultiView: selectedTool.isMultiView || false,
          activeView: 0,
          angleImages: selectedTool.angleImages || []
        });
      }
      else if (selectedTool.type === 'coach' || selectedTool.category === 'trainer') {
        Object.assign(newElement, {
          width: 35,
          height: 90,
          isMultiView: selectedTool.isMultiView || false,
          activeView: 0,
          angleImages: selectedTool.angleImages || []
        });
      }

      onElementAdd(newElement)
      setElementIdCounter(prev => prev + 1)
      return
    }

    // Text Tool
    if (selectedTool === 'text') {
      // Create default text element immediately
      const newId = elementIdCounter;
      const newElement = {
        id: newId,
        type: 'text',
        x: point.x,
        y: point.y,
        text: 'Text',
        fontSize: 20,
        fill: selectedColor,
        draggable: true,
        fontFamily: 'Arial',
        fontStyle: 'bold'
      };

      onElementAdd(newElement);
      setElementIdCounter(prev => prev + 1);

      // Select it to show the frame (Transformer)
      onSelectElement(newId);
      setActiveToolId('select');

      // Immediately open edit mode
      setTextInput({
        x: point.x,
        y: point.y,
        value: 'Text',
        id: newId // Track ID to update existing
      });
      return;
    }

    // Drawing tools
    const drawingTools = [
      'pen',
      'line', 'line-dashed', 'line-wavy', 'line-zigzag', 'line-arc',
      'arrow-straight', 'arrow-dashed', 'arrow-wavy', 'arrow-zigzag', 'arrow-arc'
    ]
    if (drawingTools.includes(selectedTool)) {
      if (selectedTool === 'pen') {
        // Pen behaves as drag-to-draw
        setIsDrawing(true)
        setDrawingPoints([point.x, point.y])
      } else {
        // Shapes

        // ARC SPECIAL LOGIC: 3 Steps (Start -> End -> Control)
        if (selectedTool.includes('arc')) {
          if (!isDrawing) {
            // Step 1: Start
            setIsDrawing(true)
            setDrawingStage(1) // Waiting for End
            setDrawingPoints([point.x, point.y])
          } else if (drawingStage === 1) {
            // Step 2: Set End, Start Phase 3 (Control)
            // We have Start in drawingPoints[0,1]
            // Add End Point
            const startX = drawingPoints[0];
            const startY = drawingPoints[1];
            setDrawingPoints([startX, startY, point.x, point.y]) // Store Start and End
            setDrawingStage(2) // Waiting for Control
          } else if (drawingStage === 2) {
            // Step 3: Set Control, Finish
            finishDrawingShape(point);
          }
        }
        // STANDARD SHAPES: 2 Steps (Start -> End)
        else {
          if (isDrawing) {
            // Second Click: FINISH
            finishDrawingShape(point);
          } else {
            // First Click: START
            setIsDrawing(true)
            setDrawingStage(1)
            setDrawingPoints([point.x, point.y])
          }
        }
      }

      // This line was problematic for shapes, as handleMouseMove handles preview.
      // For pen, it's fine, but for shapes, it would reset the preview.
      // Let's remove it as handleMouseMove will manage the preview.
      // if (drawingLineRef.current) {
      //   drawingLineRef.current.points([point.x, point.y])
      // }
    }
  }, [selectedTool, onSelectElement, isDrawing, drawingPoints, drawingStage, elementIdCounter, onElementAdd, selectedColor]) // Added dependencies

  /**
   * Handle mouse move - update drawing
   */
  const handleMouseMove = useCallback((e) => {
    if (!isDrawing || !selectedTool) return

    const stage = e.target.getStage()
    const point = stage.getPointerPosition()

    const drawingTools = [
      'pen',
      'line', 'line-dashed', 'line-wavy', 'line-zigzag', 'line-arc',
      'arrow-straight', 'arrow-dashed', 'arrow-wavy', 'arrow-zigzag', 'arrow-arc'
    ]
    if (drawingTools.includes(selectedTool)) {

      let newPoints;
      let previewPoints = [];

      if (selectedTool === 'pen') {
        // Freehand: Append points
        newPoints = [...drawingPoints, point.x, point.y]
        previewPoints = newPoints;
        setDrawingPoints(newPoints)
      } else {
        // Shapes

        if (selectedTool.includes('arc')) {
          if (drawingStage === 1) {
            // Placing End Point (Line Preview)
            // drawingPoints has [StartX, StartY]
            const startX = drawingPoints[0];
            const startY = drawingPoints[1];

            // Preview: Start -> Mouse
            previewPoints = [startX, startY, point.x, point.y];
          }
          else if (drawingStage === 2) {
            // Placing Control Point
            // drawingPoints has [StartX, StartY, EndX, EndY]
            // Ensure we have enough points (React state update might be pending)
            if (drawingPoints.length < 4) return;

            const startX = drawingPoints[0];
            const startY = drawingPoints[1];
            const endX = drawingPoints[2];
            const endY = drawingPoints[3];

            // Preview: Start -> Control (Mouse) -> End
            previewPoints = [startX, startY, point.x, point.y, endX, endY];
          }
        }
        else {
          // Standard Shapes
          const startX = drawingPoints[0];
          const startY = drawingPoints[1];
          newPoints = [startX, startY, point.x, point.y];
          setDrawingPoints(newPoints) // Standard updates state

          // Geo calc for standard
          if (newPoints.length === 4) {
            const p1 = { x: newPoints[0], y: newPoints[1] };
            const p2 = { x: newPoints[2], y: newPoints[3] };
            if (selectedTool.includes('zigzag')) previewPoints = getZigZagPoints(p1, p2);
            else if (selectedTool.includes('wavy')) previewPoints = getWavyPoints(p1, p2);
            else previewPoints = newPoints;
          }
        }
      }

      if (drawingLineRef.current) {
        drawingLineRef.current.points(previewPoints)
        drawingLineRef.current.getLayer().batchDraw()
      }
    }
  }, [isDrawing, drawingPoints, selectedTool, drawingStage])

  /**
   * Handle mouse up - finish drawing
   */
  const finishDrawingShape = (endPoint) => {
    // Finalize the shape
    let finalPoints = [];

    if (selectedTool === 'pen') {
      finalPoints = [...drawingPoints, endPoint.x, endPoint.y];
    } else {
      // Shapes

      if (selectedTool.includes('arc') && drawingStage === 2) {
        // ARC Finalization (Phase 3)
        // drawingPoints: [StartX, StartY, EndX, EndY]
        // endPoint (cursor) is Control Point
        const startX = drawingPoints[0];
        const startY = drawingPoints[1];
        const endX = drawingPoints[2];
        const endY = drawingPoints[3];

        // Konva Line with tension=0.5 needs points in sequence
        // Start -> Control -> End
        finalPoints = [startX, startY, endPoint.x, endPoint.y, endX, endY];
      }
      else {
        // Standard Shapes
        const startX = drawingPoints[0];
        const startY = drawingPoints[1];
        const p1 = { x: startX, y: startY };
        const p2 = { x: endPoint.x, y: endPoint.y };

        if (selectedTool.includes('zigzag')) finalPoints = getZigZagPoints(p1, p2);
        else if (selectedTool.includes('wavy')) finalPoints = getWavyPoints(p1, p2);
        else finalPoints = [startX, startY, endPoint.x, endPoint.y];
      }
    }

    const newElement = {
      id: elementIdCounter,
      type: selectedTool,
      points: finalPoints,
      stroke: selectedColor,
      strokeWidth: selectedTool === 'pen' ? 3 : 3,
      lineCap: 'round',
      lineJoin: 'round',
      draggable: true,
      tension: selectedTool.includes('arc') ? 0.5 : 0
    }

    if (selectedTool.includes('arrow')) {
      newElement.arrowLength = 10
      newElement.pointerLength = 12
      newElement.pointerWidth = 12
    }

    if (selectedTool.includes('dashed')) {
      newElement.dash = [10, 5]
    }

    onElementAdd(newElement)
    setElementIdCounter(prev => prev + 1)

    // Reset drawing state
    setIsDrawing(false)
    setDrawingStage(0)
    setDrawingPoints([])
    if (drawingLineRef.current) {
      drawingLineRef.current.points([])
    }
  };

  /**
   * Handle mouse up - finish drawing (ONLY FOR PEN)
   */
  const handleMouseUp = useCallback((e) => {
    if (!isDrawing) return

    // For shapes, MouseUp does nothing (we wait for 2nd click in MouseDown)
    if (selectedTool !== 'pen') return;

    const stage = e.target.getStage()
    const point = stage.getPointerPosition()

    finishDrawingShape(point);

  }, [isDrawing, drawingPoints, selectedTool, selectedColor, elementIdCounter, onElementAdd])

  /**
   * Handle Double Click on Stage
   * Trigger edit for text elements
   */
  const handleStageDblClick = useCallback((e) => {
    // Check if clicked on a Node
    const clickedNode = e.target;
    if (clickedNode === e.target.getStage()) {
      // Clicked on empty stage
      return;
    }

    // Check if it's a Text node or part of a Text Group
    // Our structure: Group -> Text
    // clicking Text node gives the text shape.
    const group = clickedNode.getParent(); // Assuming Group
    const elementId = group.attrs.id; // We key groups by ID? Actually key={element.id} is prop, attrs.id not set by Konva automatically?
    // Wait, <Group key={element.id} ...> does NOT set konva ID.
    // We need to find the element from `elements` array based on...
    // Actually, we can just check if we have a selectedElementId and if it's text.
    // Double click usually happens on the selected element.

    // Easier approach: Use `selectedElementId` if set.
    if (selectedElementId) {
      const el = elements.find(e => e.id === selectedElementId);
      if (el && el.type === 'text') {
        // Open edit
        // We need stage pointer position or element position?
        // Element position is better.
        // Adjust for stage scale/position? 
        // `textInput` uses absolute positioning relative to container.
        // Canvas coordinates need mapping if stage is scaled/dragged.
        // BUT, `textInput` uses `top/left` styles. `point.x` from handler is stage pointer position.
        // We need absolute client coordinates relative to container?
        // `point` in handleMouseDown comes from `stage.getPointerPosition()`.
        // which is {x, y} in canvas space.
        // The CSS handles canvas space?
        // No, the `text-box-container` is absolute. `top: textInput.y`. 
        // This implies `textInput.y` should be in pixels relative to container.
        // Konva `getPointerPosition` returns relative to stage (if unscaled?).
        // If stage has `scale` or `x,y`, `getPointerPosition` returns "pointer position relative to stage container".
        // SO it is screen pixels relative to container top-left. Correct.

        const stage = e.target.getStage();
        const p = stage.getPointerPosition();

        setTextInput({
          x: p.x, // Or el.x? If el.x is transformed? 
          // Use pointer position for input box location so it's under cursor.
          y: p.y,
          value: el.text,
          id: el.id
        });
      }
    }
  }, [selectedElementId, elements]);

  /**
   * Get initial rotation based on element type
   * Players and goalkeepers should face the goal (up = -90°)
   */
  const getInitialRotation = (type) => {
    switch (type) {
      case 'goalkeeper':
      case 'player':
      case 'coach':
      case 'trainer':
        return -90 // Face towards goal (up)
      case 'ball':
      case 'cone':
      case 'hurdle':
      case 'equipment':
      default:
        return 0 // Default orientation
    }
  }

  /**
   * Handle drop event from drag and drop
   */
  const handleDrop = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)

    try {
      const assetData = JSON.parse(e.dataTransfer.getData('application/json'))

      if (!assetData || !assetData.type) return

      const stage = stageRef.current
      if (!stage) return

      const stageBox = stage.container().getBoundingClientRect()
      const x = (e.clientX - stageBox.left) * (stage.width() / stageBox.width)
      const y = (e.clientY - stageBox.top) * (stage.height() / stageBox.height)

      // Base element properties (Metric)
      const newElement = {
        id: elementIdCounter,
        type: assetData.type,
        x: x / scale, // Normalize to meters
        y: y / scale,
        rotation: getInitialRotation(assetData.type), // Apply initial rotation
        scaleX: 1,
        scaleY: 1,
        width: assetData.width || 50, // These are arbitrary 'units' from TopAssetBar, handled in render
        height: assetData.height || 50,
        src: assetData.src,
        thumb: assetData.thumb
      }

      // Add type-specific properties
      switch (assetData.type) {
        case 'goalkeeper':
          Object.assign(newElement, {
            pose: 'normal',
            color: '#FF9800',
            width: 35, // Adjusted for ratio ~0.38 (191/500)
            height: 90,
            // Multi-view support
            isMultiView: assetData.isMultiView || false,
            activeView: 0, // Start facing front
            angleImages: assetData.angleImages || []
          })
          break

        case 'player':
          Object.assign(newElement, {
            color: '#FFEB3B', // Yellow like in reference image
            width: 32, // Adjusted for ratio ~0.35 (176/500)
            height: 90,
            // Multi-view support  
            isMultiView: assetData.isMultiView || false,
            activeView: 0, // Start facing front
            angleImages: assetData.angleImages || []
          })
          break

        case 'coach':
          Object.assign(newElement, {
            width: 35,
            height: 90,
            isMultiView: assetData.isMultiView || false,
            activeView: 0,
            angleImages: assetData.angleImages || []
          })
          break

        case 'ball':
          Object.assign(newElement, {
            radius: 12
          })
          break

        case 'cone':
          Object.assign(newElement, {
            color: '#FF9800',
            size: 20
          })
          break

        case 'hurdle':
          Object.assign(newElement, {
            width: 40,
            height: 30
          })
          break

        case 'flag':
          Object.assign(newElement, {
            color: '#F44336',
            height: 50
          })
          break

        case 'wall':
          Object.assign(newElement, {
            width: 60,
            height: 40,
            color: '#9E9E9E'
          })
          break

        case 'mini-goal':
          Object.assign(newElement, {
            width: 40,
            height: 30
          })
          break
      }

      onElementAdd(newElement)
      setElementIdCounter(prev => prev + 1)
    } catch (error) {
      console.error('Error handling drop:', error)
    }
  }, [elementIdCounter, onElementAdd])

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'copy'
  }, [])

  const handleDragEnter = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      const data = e.dataTransfer.getData('application/json')
      if (data) {
        const assetData = JSON.parse(data)
        if (assetData && assetData.type === 'goalkeeper') {
          setIsDragOver(true)
        }
      }
    } catch (error) {
      // Ignore
    }
  }, [])

  const handleDragLeave = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragOver(false)
    }
  }, [])

  /**
   * Handle element click - select element
   */
  const handleElementClick = useCallback((e, elementId) => {
    if (selectedTool === 'delete') {
      onElementDelete(elementId)
      onSelectElement(null)
    } else if (selectedTool === 'select') {
      e.cancelBubble = true
      onSelectElement(elementId)
    }
  }, [selectedTool, onElementDelete, onSelectElement])

  /**
   * Handle element drag end
   */
  const handleElementDragEnd = useCallback((e, elementId) => {
    const node = e.target
    onElementUpdate(elementId, {
      x: node.x(),
      y: node.y(),
    })
  }, [onElementUpdate])

  /**
   * Handle element transform end
   */
  const handleElementTransformEnd = useCallback((e, elementId) => {
    const node = e.target
    const rotation = node.rotation()

    // Calculate new active view based on rotation
    // getImageIndexByRotation returns '01' to '08'
    // We need 0-based index for array (0-7)
    const viewIndex = parseInt(getImageIndexByRotation(rotation)) - 1;

    onElementUpdate(elementId, {
      x: node.x(),
      y: node.y(),
      rotation: rotation,
      scaleX: node.scaleX(),
      scaleY: node.scaleY(),
      activeView: viewIndex
    })
  }, [onElementUpdate])

  /**
   * Render field background with grass texture or full stadium image
   */
  const renderFieldBackground = () => {
    // 1. If we have a specific loaded image (High Res)
    if (imagePath && stadiumImage) {
      return (
        <Group>
          {/* Fill background color to ensure no gaps */}
          <Rect
            x={0}
            y={0}
            width={canvasWidth}
            height={canvasHeight}
            fill="#4a9d3a"
          />
          <KonvaImage
            image={stadiumImage}
            x={0}
            y={0}
            width={canvasWidth}
            height={canvasHeight}
          />
        </Group>
      )
    }

    // Fallback: Green background if image loading
    return (
      <Group>
        <Rect
          x={0}
          y={0}
          width={canvasWidth}
          height={canvasHeight}
          fill="#4a9d3a"
        />
        {/* Field lines - simplified for now */}
        <Line
          points={[0, canvasHeight / 2, canvasWidth, canvasHeight / 2]}
          stroke="#ffffff"
          strokeWidth={2}
          opacity={0.8}
        />
      </Group>
    )
  }

  /**
   * Render arrow head(s) - supports single and double arrows
   */
  const renderArrowHead = (element) => {
    if (!element.points || element.points.length < 4) return null

    const points = element.points
    const lastX = points[points.length - 2]
    const lastY = points[points.length - 1]
    const prevX = points[points.length - 4] || points[0]
    const prevY = points[points.length - 3] || points[1]

    const angle = Math.atan2(lastY - prevY, lastX - prevX)
    const arrowLength = element.pointerLength || 15
    const arrowWidth = element.pointerWidth || 15

    const arrowColor = element.stroke || '#000000'
    const arrowStrokeWidth = element.strokeWidth || 5

    // Single arrow head
    const arrowPoints = [
      lastX,
      lastY,
      lastX - arrowLength * Math.cos(angle - Math.PI / 6),
      lastY - arrowLength * Math.sin(angle - Math.PI / 6),
      lastX - arrowLength * Math.cos(angle + Math.PI / 6),
      lastY - arrowLength * Math.sin(angle + Math.PI / 6),
    ]

    const arrowHeads = [
      <Line
        key="arrow-head-1"
        points={arrowPoints}
        fill={arrowColor}
        stroke={arrowColor}
        strokeWidth={arrowStrokeWidth}
        closed
        lineJoin="round"
        lineCap="round"
      />
    ]

    // Double arrow - add arrow at start too
    if (element.type && element.type.includes('double')) {
      const firstX = points[0]
      const firstY = points[1]
      const secondX = points[2] || points[0]
      const secondY = points[3] || points[1]

      const startAngle = Math.atan2(secondY - firstY, secondX - firstX) + Math.PI

      const startArrowPoints = [
        firstX,
        firstY,
        firstX - arrowLength * Math.cos(startAngle - Math.PI / 6),
        firstY - arrowLength * Math.sin(startAngle - Math.PI / 6),
        firstX - arrowLength * Math.cos(startAngle + Math.PI / 6),
        firstY - arrowLength * Math.sin(startAngle + Math.PI / 6),
      ]

      arrowHeads.push(
        <Line
          key="arrow-head-2"
          points={startArrowPoints}
          fill={arrowColor}
          stroke={arrowColor}
          strokeWidth={arrowStrokeWidth}
          closed
          lineJoin="round"
          lineCap="round"
        />
      )
    }

    return <Group>{arrowHeads}</Group>
  }

  /**
   * Render element
   */
  const renderElement = (element) => {
    const isSelected = selectedElementId === element.id
    // Logic: Default to Schematic unless 'realistic' is requested AND we have an image
    const isSchematic = true; // Default to schematic mode
    const hasImage = element.src && element.src.length > 0;

    const commonProps = {
      draggable: selectedTool === 'select',
      onDragEnd: (e) => handleElementDragEnd(e, element.id),
      onTransformEnd: (e) => handleElementTransformEnd(e, element.id),
      onClick: (e) => handleElementClick(e, element.id),
      onTap: (e) => handleElementClick(e, element.id),
      ref: (node) => {
        if (node) {
          nodeRefs.current[element.id] = node
        } else {
          delete nodeRefs.current[element.id]
        }
      },
      id: String(element.id),
      name: 'drawing-shape',
      x: element.x,
      y: element.y,
      rotation: element.rotation || 0,
      scaleX: element.scaleX || 1,
      scaleY: element.scaleY || 1,
    }

    // --- REALISTIC IMAGE RENDERING ---
    if (!isSchematic && hasImage) {
      return (
        <Group
          key={element.id}
          {...commonProps}
          offsetX={element.width / 2}
          offsetY={element.height / 2}
        >
          <URLImage
            src={element.src}
            x={0}
            y={0}
            width={element.width}
            height={element.height}
          />
        </Group>
      );
    }

    // --- SCHEMATIC VECTOR RENDERING ---
    switch (element.type) {
      case 'player':
        // Use multi-view if available
        // Debug: log element properties
        console.log('Rendering player/gk:', element.type, 'isMultiView:', element.isMultiView, 'angleImages:', element.angleImages?.length);

        if (element.isMultiView && element.angleImages && element.angleImages.length > 0) {
          return (
            <MultiViewCharacter
              key={element.id}
              element={element}
              commonProps={commonProps}
            />
          );
        }
        // Fallback to schematic
        return (
          <Group key={element.id} {...commonProps}>
            <Circle
              radius={15}
              fill="#0b1019" // Dark background
              stroke="#3b82f6" // Blue for player
              strokeWidth={2}
              shadowColor="#3b82f6"
              shadowBlur={10}
            />
            <Text
              text="P"
              fontSize={14}
              fontFamily="Rajdhani, sans-serif"
              fontStyle="bold"
              fill="#3b82f6"
              align="center"
              verticalAlign="middle"
              offsetX={4}
              offsetY={6}
            />
          </Group>
        );

      case 'coach':
        // Use multi-view if available
        if (element.isMultiView && element.angleImages) {
          return (
            <MultiViewCharacter
              key={element.id}
              element={element}
              commonProps={commonProps}
            />
          );
        }
        // Fallback for coach (can add schematic representation if needed)
        // Or fall through to default which handles images
        // For now, let's treat it similar to player but maybe different color/text if schematic
        return (
          <Group key={element.id} {...commonProps}>
            <URLImage
              src={element.src || element.thumb}
              width={element.width || 30}
              height={element.height || 30}
              offsetX={(element.width || 30) / 2}
              offsetY={(element.height || 30) / 2}
              opacity={element.opacity || 1}
            />
          </Group>
        );

      case 'goalkeeper':
        // Use multi-view if available
        if (element.isMultiView && element.angleImages) {
          return (
            <MultiViewCharacter
              key={element.id}
              element={element}
              commonProps={commonProps}
            />
          );
        }
        // Fallback to schematic
        return (
          <Group key={element.id} {...commonProps}>
            <Circle
              radius={15}
              fill="#0b1019"
              stroke="#00ff9d" // Green for GK
              strokeWidth={2}
              shadowColor="#00ff9d"
              shadowBlur={10}
            />
            <Text
              text="GK"
              fontSize={12}
              fontFamily="Rajdhani, sans-serif"
              fontStyle="bold"
              fill="#00ff9d"
              align="center"
              verticalAlign="middle"
              offsetX={8}
              offsetY={5}
            />
          </Group>
        );



      case 'ball':
        return (
          <Group key={element.id} {...commonProps}>
            <Circle radius={6} fill="#ffffff" shadowColor="#ffffff" shadowBlur={5} />
          </Group>
        );

      case 'cone':
        return (
          <Group key={element.id} {...commonProps}>
            <RegularPolygon sides={3} radius={10} fill="#f97316" stroke="#f97316" strokeWidth={1} />
          </Group>
        );

      case 'hurdle':
        return (
          <Group key={element.id} {...commonProps}>
            <Rect x={-15} y={-5} width={30} height={10} stroke="#fbbf24" strokeWidth={2} cornerRadius={2} />
          </Group>
        );

      case 'flag':
        return (
          <Group key={element.id} {...commonProps}>
            <Line points={[0, 0, 0, -20]} stroke="#ef4444" strokeWidth={2} />
            <RegularPolygon sides={3} radius={8} fill="#ef4444" x={4} y={-16} rotation={90} />
          </Group>
        );

      case 'text':
        return (
          <Group key={element.id} {...commonProps}>
            <Text
              text={element.text}
              fontSize={element.fontSize || 20}
              fontFamily={element.fontFamily || 'Arial'}
              fontStyle={element.fontStyle || 'normal'}
              fill={element.fill || element.stroke || '#000000'}
              align="center"
              verticalAlign="middle"
              width={element.width} // Optional wrapping
            />
          </Group>
        );

      case 'pen':
      case 'line':
      case 'line-dashed':
      case 'line-wavy':
      case 'line-zigzag':
      case 'line-arc':
        return (
          <Group key={element.id} {...commonProps}>
            <Line
              points={element.points}
              stroke={element.stroke || '#f59e0b'}
              strokeWidth={element.strokeWidth || 3}
              hitStrokeWidth={20}
              lineCap={element.lineCap}
              lineJoin={element.lineJoin}
              tension={element.tension || 0}
              dash={element.dash}
            />
          </Group>
        );

      case 'arrow-straight':
      case 'arrow-dashed':
      case 'arrow-wavy':
      case 'arrow-zigzag':
      case 'arrow-arc':
        return (
          <Group key={element.id} {...commonProps}>
            <Arrow
              points={element.points}
              stroke={element.stroke || '#f59e0b'}
              strokeWidth={element.strokeWidth || 3}
              hitStrokeWidth={20}
              fill={element.stroke || '#f59e0b'}
              lineCap={element.lineCap}
              lineJoin={element.lineJoin}
              tension={element.tension || 0}
              dash={element.dash}
              pointerLength={element.pointerLength || 10}
              pointerWidth={element.pointerWidth || 10}
            />
          </Group>
        );

      case 'image':
      default:
        if (hasImage) {
          return (
            <Group key={element.id} {...commonProps}>
              <URLImage
                src={element.src || element.thumb}
                x={-(element.width || 50) / 2}
                y={-(element.height || 50) / 2}
                width={element.width || 50}
                height={element.height || 50}
              />
            </Group>
          );
        }
        return null;
    }
  }



  /**
   * Render drawing preview (while drawing)
   */
  const renderDrawingPreview = () => {
    if (!isDrawing || !drawingPoints.length) return null

    const tool = selectedTool
    const points = drawingPoints
    const strokeColor = selectedColor
    const strokeWidth = tool.includes('arrow') ? 5 : 3

    if (['pen', 'line', 'line-dashed', 'line-wavy', 'line-zigzag', 'line-arc'].includes(tool)) {
      return (
        <Line
          ref={drawingLineRef}
          points={points}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          lineCap="round"
          lineJoin="round"
          dash={tool.includes('dashed') ? [10, 5] : undefined}
          tension={tool.includes('arc') || tool === 'pen' ? 0.5 : 0} // Only Arc/Pen gets tension
          globalCompositeOperation="source-over"
        />
      )
    }

    if (tool && tool.includes('arrow')) {
      return (
        <Group>
          <Line
            ref={drawingLineRef}
            points={points}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            lineCap="round"
            tension={tool.includes('arc') ? 0.5 : 0}
            dash={tool.includes('dashed') ? [10, 5] : undefined}
          />
        </Group>
      )
    }

    return null
  }

  // Determine cursor style
  const getCursorStyle = () => {
    if (selectedTool === 'select') return 'default'
    if (['pen', 'line', 'arrow-straight', 'arrow-curved', 'line-dashed', 'arrow-dashed-curved'].includes(selectedTool)) {
      return isDrawing ? 'crosshair' : 'crosshair'
    }
    if (selectedTool === 'delete') return 'not-allowed'
    if (typeof selectedTool === 'object') return 'crosshair' // Stamp mode cursor
    return 'default'
  }

  return (
    <div
      className={`field-canvas-container ${isDragOver ? 'drag-over' : ''}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
    >
      {/* Cinematic Blur Background */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundImage: `url(${imagePath})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(20px) brightness(0.6)',
          zIndex: 0
        }}
      />

      {/* 2D Konva Canvas for drawing and elements */}
      <div style={{ position: 'relative', zIndex: 1, boxShadow: '0 0 50px rgba(0,0,0,0.5)' }}>
        <Stage
          ref={stageRef}
          width={canvasWidth}
          height={canvasHeight}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onDblClick={handleStageDblClick}
          style={{ cursor: getCursorStyle() }}
        >
          <Layer>
            {renderFieldBackground()}
            {elements.map(renderElement)}
            {renderDrawingPreview()}
            {selectedElementId && (
              <Transformer
                ref={transformerRef}
                borderEnabled={true}
                borderStroke="#facc15"
                borderStrokeWidth={3}
                borderDash={[]}
                anchorFill="#facc15"
                anchorStroke="#1a1a1a"
                anchorStrokeWidth={2}
                anchorSize={10}
                anchorCornerRadius={2}
                rotateEnabled={true}
                rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
                rotationSnapTolerance={5}
                rotateAnchorOffset={40}
                enabledAnchors={
                  (selectedElementId && elements.find(el => el.id === selectedElementId)?.type &&
                    ['goalkeeper', 'player', 'coach', 'trainer'].includes(elements.find(el => el.id === selectedElementId).type))
                    ? ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'top-center', 'bottom-center']
                    : ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'top-center', 'bottom-center', 'middle-left', 'middle-right']
                }
                keepRatio={
                  (selectedElementId && elements.find(el => el.id === selectedElementId)?.type &&
                    ['goalkeeper', 'player', 'coach', 'trainer'].includes(elements.find(el => el.id === selectedElementId).type))
                }
                boundBoxFunc={(oldBox, newBox) => {
                  if (Math.abs(newBox.width) < 5 || Math.abs(newBox.height) < 5) {
                    return oldBox
                  }
                  return newBox
                }}
              />
            )}
          </Layer>
        </Stage>
        {textInput && (
          <div
            className="text-box-container"
            style={{
              position: 'absolute',
              top: textInput.y,
              left: textInput.x,
              bottom: 'auto',
              right: 'auto',
              zIndex: 100
            }}
          >
            <input
              type="text"
              className="text-box-input"
              value={textInput.value}
              autoFocus
              onChange={(e) => setTextInput({ ...textInput, value: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (textInput.value.trim()) {
                    if (textInput.id) {
                      // Edit existing
                      onElementUpdate(textInput.id, { text: textInput.value });
                    } else {
                      // Create new (Fallback case)
                      const newElement = {
                        id: elementIdCounter,
                        type: 'text',
                        x: textInput.x,
                        y: textInput.y,
                        text: textInput.value,
                        fontSize: 20,
                        fill: selectedColor,
                        draggable: true,
                        fontFamily: 'Arial',
                        fontStyle: 'bold'
                      }
                      onElementAdd(newElement)
                      setElementIdCounter(prev => prev + 1)
                    }
                  }
                  setTextInput(null)
                } else if (e.key === 'Escape') {
                  setTextInput(null)
                }
              }}
              onBlur={() => {
                if (textInput.value.trim()) {
                  if (textInput.id) {
                    onElementUpdate(textInput.id, { text: textInput.value });
                  } else {
                    // Create new
                    const newElement = {
                      id: elementIdCounter,
                      type: 'text',
                      x: textInput.x,
                      y: textInput.y,
                      text: textInput.value,
                      fontSize: 20,
                      fill: selectedColor,
                      draggable: true,
                      fontFamily: 'Arial',
                      fontStyle: 'bold'
                    }
                    onElementAdd(newElement)
                    setElementIdCounter(prev => prev + 1)
                  }
                }
                setTextInput(null)
              }}
              placeholder="اكتب هنا..."
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default FieldCanvasAdvanced
