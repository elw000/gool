import { useRef, useEffect, useState } from 'react'
import { Stage, Layer, Image, Line, Text, Group, Rect, Transformer, Circle } from 'react-konva'
import { exportCanvasAsPNG, exportCanvasAsPDF } from '../utils/exportImage'
import './FieldCanvas.css'

const FIELD_DIMENSIONS = {
  full: { width: 105, height: 68 },
  half: { width: 105, height: 34 },
  penalty: { width: 40, height: 16.5 }
}

const FIELD_COLOR = '#4a9d3a'
const LINE_COLOR = '#ffffff'

function FieldCanvas({ 
  fieldType, 
  selectedTool, 
  selectedColor = '#000000',
  elements, 
  onElementAdd, 
  onElementUpdate, 
  onElementDelete,
  goalkeeperPose = 'normal'
}) {
  const stageRef = useRef(null)
  const transformerRef = useRef(null)
  const nodeRefs = useRef({})
  const [selectedElementId, setSelectedElementId] = useState(null)
  const [elementIdCounter, setElementIdCounter] = useState(1)

  // Update counter when elements change (e.g., when loading)
  useEffect(() => {
    if (elements.length > 0) {
      const maxId = Math.max(...elements.map(el => el.id || 0))
      setElementIdCounter(prev => Math.max(prev, maxId + 1))
    }
  }, [elements])

  // Scale factor for canvas (1 unit = 1 meter, scaled for display)
  const scale = 5
  const canvasWidth = FIELD_DIMENSIONS[fieldType].width * scale
  const canvasHeight = FIELD_DIMENSIONS[fieldType].height * scale

  useEffect(() => {
    const handleExportPNG = () => {
      if (!stageRef.current) return
      exportCanvasAsPNG(stageRef.current)
    }

    const handleExportPDF = async (event) => {
      if (!stageRef.current) return
      const exerciseName = event.detail?.exerciseName || 'تمرين جديد'
      await exportCanvasAsPDF(stageRef.current, exerciseName)
    }

    window.addEventListener('exportPNG', handleExportPNG)
    window.addEventListener('exportPDF', handleExportPDF)

    return () => {
      window.removeEventListener('exportPNG', handleExportPNG)
      window.removeEventListener('exportPDF', handleExportPDF)
    }
  }, [])

  const handleStageClick = (e) => {
    // Don't add element if clicking on transformer or existing element
    const clickedOnEmpty = e.target === e.target.getStage()
    if (!selectedTool || !clickedOnEmpty) {
      setSelectedElementId(null)
      return
    }

    const stage = e.target.getStage()
    const point = stage.getPointerPosition()

    const newElement = {
      id: elementIdCounter,
      type: selectedTool,
      x: point.x,
      y: point.y,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      color: selectedColor,
    }

    // Add type-specific properties
    if (selectedTool === 'text') {
      newElement.text = 'Note'
      newElement.fontSize = 16
    } else if (selectedTool === 'arrow-straight' || selectedTool === 'arrow-curved') {
      newElement.arrowLength = 50
      newElement.pointerLength = 10
      newElement.pointerWidth = 10
    } else if (selectedTool === 'line' || selectedTool === 'line-dashed' || selectedTool === 'line-wavy') {
      newElement.points = [0, 0, 50, 0]
    } else if (selectedTool === 'goalkeeper') {
      // Check for pending options from modal
      if (window._pendingGoalkeeperOptions) {
        newElement.pose = window._pendingGoalkeeperOptions.pose
        newElement.color = window._pendingGoalkeeperOptions.color
        delete window._pendingGoalkeeperOptions
      } else {
        newElement.pose = goalkeeperPose
        newElement.color = selectedColor
      }
    } else if (selectedTool === 'player') {
      newElement.color = selectedColor
    } else if (selectedTool === 'coach') {
      newElement.color = '#000000' // Coach usually black
    } else if (selectedTool === 'ball') {
      newElement.color = '#FFFFFF' // Ball is white
    } else if (['pylon', 'mini-hurdle', 'medium-hurdle', 'big-hurdle', 'marker', 'flag', 'ring', 'shield-round', 'shield-oval'].includes(selectedTool)) {
      // Equipment types
      if (window._pendingEquipmentOptions) {
        newElement.equipmentType = window._pendingEquipmentOptions.type
        delete window._pendingEquipmentOptions
      }
    }

    onElementAdd(newElement)
    setElementIdCounter(prev => prev + 1)
  }

  const handleElementDragEnd = (e, elementId) => {
    const node = e.target
    onElementUpdate(elementId, {
      x: node.x(),
      y: node.y(),
    })
  }

  const handleElementTransformEnd = (e, elementId) => {
    const node = e.target
    onElementUpdate(elementId, {
      x: node.x(),
      y: node.y(),
      rotation: node.rotation(),
      scaleX: node.scaleX(),
      scaleY: node.scaleY(),
    })
  }

  const handleElementClick = (e, elementId) => {
    if (e.evt.ctrlKey || e.evt.metaKey) {
      onElementDelete(elementId)
      setSelectedElementId(null)
    } else {
      e.cancelBubble = true
      setSelectedElementId(elementId)
    }
  }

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

  const renderField = () => {
    const lines = []
    
    // Field background
    lines.push(
      <Rect
        key="field-bg"
        x={0}
        y={0}
        width={canvasWidth}
        height={canvasHeight}
        fill={FIELD_COLOR}
      />
    )
    
    if (fieldType === 'full') {
      // Center line
      lines.push(
        <Line
          key="center-line"
          points={[0, canvasHeight / 2, canvasWidth, canvasHeight / 2]}
          stroke={LINE_COLOR}
          strokeWidth={3}
        />
      )
      // Center circle
      const centerRadius = Math.min(canvasWidth, canvasHeight) * 0.15
      lines.push(
        <Line
          key="center-circle"
          points={Array.from({ length: 64 }, (_, i) => {
            const angle = (i / 64) * Math.PI * 2
            return [
              canvasWidth / 2 + Math.cos(angle) * centerRadius,
              canvasHeight / 2 + Math.sin(angle) * centerRadius
            ]
          }).flat()}
          stroke={LINE_COLOR}
          strokeWidth={3}
          closed={true}
        />
      )
      // Penalty areas (simplified)
      const penaltyWidth = canvasWidth * 0.16
      const penaltyHeight = canvasHeight * 0.35
      // Top penalty area
      lines.push(
        <Line
          key="penalty-top"
          points={[
            (canvasWidth - penaltyWidth) / 2, 0,
            (canvasWidth + penaltyWidth) / 2, 0,
            (canvasWidth + penaltyWidth) / 2, penaltyHeight,
            (canvasWidth - penaltyWidth) / 2, penaltyHeight
          ]}
          stroke={LINE_COLOR}
          strokeWidth={3}
          closed={true}
        />
      )
      // Bottom penalty area
      lines.push(
        <Line
          key="penalty-bottom"
          points={[
            (canvasWidth - penaltyWidth) / 2, canvasHeight,
            (canvasWidth + penaltyWidth) / 2, canvasHeight,
            (canvasWidth + penaltyWidth) / 2, canvasHeight - penaltyHeight,
            (canvasWidth - penaltyWidth) / 2, canvasHeight - penaltyHeight
          ]}
          stroke={LINE_COLOR}
          strokeWidth={3}
          closed={true}
        />
      )
    } else if (fieldType === 'half') {
      // Goal line at the bottom
      lines.push(
        <Line
          key="goal-line"
          points={[0, canvasHeight, canvasWidth, canvasHeight]}
          stroke={LINE_COLOR}
          strokeWidth={4}
        />
      )
      // Penalty area
      const penaltyWidth = canvasWidth * 0.32
      const penaltyHeight = canvasHeight * 0.7
      lines.push(
        <Line
          key="penalty-area"
          points={[
            (canvasWidth - penaltyWidth) / 2, canvasHeight,
            (canvasWidth + penaltyWidth) / 2, canvasHeight,
            (canvasWidth + penaltyWidth) / 2, canvasHeight - penaltyHeight,
            (canvasWidth - penaltyWidth) / 2, canvasHeight - penaltyHeight
          ]}
          stroke={LINE_COLOR}
          strokeWidth={3}
          closed={true}
        />
      )
    } else if (fieldType === 'penalty') {
      // Goal line at the bottom
      lines.push(
        <Line
          key="goal-line"
          points={[0, canvasHeight, canvasWidth, canvasHeight]}
          stroke={LINE_COLOR}
          strokeWidth={4}
        />
      )
      // Penalty box (this IS the penalty area)
      lines.push(
        <Line
          key="penalty-box"
          points={[
            0, canvasHeight,
            canvasWidth, canvasHeight,
            canvasWidth, 0,
            0, 0
          ]}
          stroke={LINE_COLOR}
          strokeWidth={3}
          closed={true}
        />
      )
    }
    
    // Border
    lines.push(
      <Line
        key="border"
        points={[0, 0, canvasWidth, 0, canvasWidth, canvasHeight, 0, canvasHeight]}
        stroke={LINE_COLOR}
        strokeWidth={4}
        closed={true}
      />
    )
    
    return <Group>{lines}</Group>
  }

  const renderElement = (element) => {
    const commonProps = {
      key: element.id,
      draggable: true,
      onDragEnd: (e) => handleElementDragEnd(e, element.id),
      onTransformEnd: (e) => handleElementTransformEnd(e, element.id),
      onClick: (e) => handleElementClick(e, element.id),
      ref: (node) => {
        if (node) {
          nodeRefs.current[element.id] = node
        } else {
          delete nodeRefs.current[element.id]
        }
      },
      x: element.x,
      y: element.y,
      rotation: element.rotation || 0,
      scaleX: element.scaleX || 1,
      scaleY: element.scaleY || 1,
    }

    switch (element.type) {
      case 'goalkeeper':
        const pose = element.pose || goalkeeperPose || 'normal'
        const gkColor = element.color || '#FF9800'
        
        // Handle different poses - diving/leaping
        if (pose === 'space-left' || pose === 'diving') {
          return (
            <Group {...commonProps}>
              <Rect
                x={-15}
                y={-15}
                width={30}
                height={30}
                fill={gkColor}
                cornerRadius={5}
                rotation={-20}
              />
              <Text text="🥅" x={-10} y={-10} fontSize={24} />
            </Group>
          )
        } else if (pose === 'space-right') {
          return (
            <Group {...commonProps}>
              <Rect
                x={-15}
                y={-15}
                width={30}
                height={30}
                fill={gkColor}
                cornerRadius={5}
                rotation={20}
              />
              <Text text="🥅" x={-10} y={-10} fontSize={24} />
            </Group>
          )
        }
        
        const gkHeight = pose === 'low' ? 25 : 40
        const gkY = pose === 'low' ? -12 : -20
        return (
          <Group {...commonProps}>
            <Rect
              x={-15}
              y={gkY}
              width={30}
              height={gkHeight}
              fill={gkColor}
              cornerRadius={5}
            />
            <Text text="🥅" x={-10} y={gkY + 5} fontSize={pose === 'low' ? 20 : 30} />
          </Group>
        )
      
      case 'player':
        const playerColor = element.color || '#000000'
        return (
          <Group {...commonProps}>
            <Rect
              x={-12}
              y={-20}
              width={24}
              height={40}
              fill={playerColor}
              cornerRadius={4}
            />
            <Text text="👤" x={-8} y={-15} fontSize={24} />
          </Group>
        )
      
      case 'coach':
        return (
          <Group {...commonProps}>
            <Rect
              x={-12}
              y={-20}
              width={24}
              height={40}
              fill="#000000"
              cornerRadius={4}
            />
            <Text text="👔" x={-8} y={-15} fontSize={24} />
          </Group>
        )
      
      case 'ball':
        return (
          <Group {...commonProps}>
            <Circle
              x={0}
              y={0}
              radius={12}
              fill="#FFFFFF"
              stroke="#000000"
              strokeWidth={2}
            />
            <Text text="⚽" x={-8} y={-8} fontSize={16} />
          </Group>
        )
      
      case 'cone':
        return (
          <Group {...commonProps}>
            <Rect
              x={-8}
              y={-8}
              width={16}
              height={16}
              fill="#ff9800"
            />
            <Text text="🔺" x={-10} y={-10} fontSize={20} />
          </Group>
        )
      
      case 'hurdle':
        return (
          <Group {...commonProps}>
            <Rect
              x={-20}
              y={-5}
              width={40}
              height={10}
              fill="#9c27b0"
            />
          </Group>
        )
      
      case 'arrow-straight':
        const arrowLength = element.arrowLength || 50
        const pointerLength = element.pointerLength || 12
        const pointerWidth = element.pointerWidth || 12
        const arrowColor = element.color || '#000000'
        return (
          <Group {...commonProps}>
            <Line
              points={[0, 0, arrowLength, 0]}
              stroke={arrowColor}
              strokeWidth={5}
              lineCap="round"
              lineJoin="round"
            />
            {/* Arrow head */}
            <Line
              points={[arrowLength, 0, arrowLength - pointerLength, -pointerWidth / 2]}
              stroke={arrowColor}
              strokeWidth={5}
              lineCap="round"
              lineJoin="round"
            />
            <Line
              points={[arrowLength, 0, arrowLength - pointerLength, pointerWidth / 2]}
              stroke={arrowColor}
              strokeWidth={5}
              lineCap="round"
              lineJoin="round"
            />
          </Group>
        )
      
      case 'arrow-curved':
        const curvedLength = element.arrowLength || 50
        const curvedColor = element.color || '#000000'
        return (
          <Group {...commonProps}>
            <Line
              points={[0, 0, curvedLength * 0.7, -curvedLength * 0.3, curvedLength, 0]}
              stroke={curvedColor}
              strokeWidth={3}
              lineCap="round"
              tension={0.5}
            />
            {/* Arrow head */}
            <Line
              points={[curvedLength, 0, curvedLength - 10, -5]}
              stroke={curvedColor}
              strokeWidth={3}
              lineCap="round"
            />
            <Line
              points={[curvedLength, 0, curvedLength - 10, 5]}
              stroke={curvedColor}
              strokeWidth={3}
              lineCap="round"
            />
          </Group>
        )
      
      case 'line':
        const lineColor = element.color || '#000000'
        return (
          <Line
            {...commonProps}
            points={element.points || [0, 0, 50, 0]}
            stroke={lineColor}
            strokeWidth={3}
            lineCap="round"
          />
        )
      
      case 'line-dashed':
        const dashColor = element.color || '#000000'
        return (
          <Line
            {...commonProps}
            points={element.points || [0, 0, 50, 0]}
            stroke={dashColor}
            strokeWidth={3}
            dash={[10, 5]}
            lineCap="round"
          />
        )
      
      case 'line-wavy':
        const wavyColor = element.color || '#000000'
        return (
          <Line
            {...commonProps}
            points={element.points || [0, 0, 50, 0]}
            stroke={wavyColor}
            strokeWidth={3}
            tension={0.5}
            lineCap="round"
          />
        )
      
      case 'pylon':
      case 'equipment':
        const eqType = element.equipmentType || 'pylon'
        return (
          <Group {...commonProps}>
            <Rect
              x={-8}
              y={-8}
              width={16}
              height={16}
              fill={eqType === 'pylon' ? '#F44336' : '#FF9800'}
            />
            <Text text="🔺" x={-10} y={-10} fontSize={20} />
          </Group>
        )
      
      case 'mini-hurdle':
      case 'medium-hurdle':
      case 'big-hurdle':
        const hurdleWidth = element.type === 'big-hurdle' ? 50 : element.type === 'medium-hurdle' ? 40 : 30
        return (
          <Group {...commonProps}>
            <Rect
              x={-hurdleWidth / 2}
              y={-5}
              width={hurdleWidth}
              height={10}
              fill="#9c27b0"
            />
          </Group>
        )
      
      case 'text':
        const textColor = element.color || '#000000'
        return (
          <Text
            {...commonProps}
            text={element.text || 'Note'}
            fontSize={element.fontSize || 16}
            fill={textColor}
            padding={5}
            align="center"
            verticalAlign="middle"
          />
        )
      
      default:
        return null
    }
  }

  /**
   * Handle drop event from drag and drop
   */
  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
    
    try {
      const assetData = JSON.parse(e.dataTransfer.getData('application/json'))
      
      if (assetData && assetData.type === 'goalkeeper') {
        const stage = stageRef.current
        if (!stage) return
        
        // Get drop position relative to stage
        const stageBox = stage.container().getBoundingClientRect()
        const x = (e.clientX - stageBox.left) * (stage.width() / stageBox.width)
        const y = (e.clientY - stageBox.top) * (stage.height() / stageBox.height)
        
        // Use calculated position
        const pointerPos = { x, y }
        
        const newElement = {
          id: elementIdCounter,
          type: 'goalkeeper',
          x: pointerPos.x,
          y: pointerPos.y,
          rotation: assetData.rotation || 0,
          scaleX: 1,
          scaleY: 1,
          pose: assetData.pose,
          color: assetData.color,
          width: assetData.width,
          height: assetData.height,
          src: assetData.src, // Store image source for future use
        }
        
        onElementAdd(newElement)
        setElementIdCounter(prev => prev + 1)
      }
    } catch (error) {
      console.error('Error handling drop:', error)
    }
  }

  /**
   * Handle drag over - prevent default to allow drop
   */
  const handleDragOver = (e) => {
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'copy'
  }

  /**
   * Handle drag enter - visual feedback
   */
  const handleDragEnter = (e) => {
    e.preventDefault()
    e.stopPropagation()
    // Only show feedback if dragging a goalkeeper asset
    try {
      const data = e.dataTransfer.getData('application/json')
      if (data) {
        const assetData = JSON.parse(data)
        if (assetData && assetData.type === 'goalkeeper') {
          setIsDragOver(true)
        }
      }
    } catch (error) {
      // Ignore parse errors
    }
  }

  /**
   * Handle drag leave - remove visual feedback
   */
  const handleDragLeave = (e) => {
    e.preventDefault()
    e.stopPropagation()
    // Only remove feedback if leaving the container
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragOver(false)
    }
  }

  return (
    <div 
      className={`field-canvas-container ${isDragOver ? 'drag-over' : ''}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
    >
      <Stage
        ref={stageRef}
        width={canvasWidth}
        height={canvasHeight}
        onClick={handleStageClick}
        style={{ cursor: selectedTool ? 'crosshair' : 'default' }}
      >
        <Layer>
          {renderField()}
          {elements.map(renderElement)}
          {selectedElementId && (
            <Transformer
              ref={transformerRef}
              borderEnabled={true}
              borderStroke="#FFEB3B"
              borderStrokeWidth={2}
              borderDash={[5, 5]}
              anchorFill="#FFEB3B"
              anchorStroke="#FFEB3B"
              anchorSize={8}
              boundBoxFunc={(oldBox, newBox) => {
                // Limit minimum size
                if (Math.abs(newBox.width) < 10 || Math.abs(newBox.height) < 10) {
                  return oldBox
                }
                return newBox
              }}
            />
          )}
        </Layer>
      </Stage>
      <div className="text-box-container">
        <input 
          type="text" 
          className="text-box-input" 
          placeholder="text box"
        />
      </div>
    </div>
  )
}

export default FieldCanvas

