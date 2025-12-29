import { useState, useEffect } from 'react'
import { sampleExercises } from '../utils/sampleExercises'
import { getImageIndexByRotation, getNextRotationAngle } from '../utils/rotationUtils'
import './SideTools.css'

function SideTools({
  fieldType,
  onFieldTypeChange,
  fieldPerspective,
  onFieldPerspectiveChange,
  goalkeeperPose,
  onGoalkeeperPoseChange,
  elements,
  onElementsChange,
  exerciseName,
  onExerciseNameChange,
  selectedElementId,
  onElementUpdate,
  selectedColor,
  onColorChange,
  activeTool
}) {
  const [savedExercises, setSavedExercises] = useState([])

  // Find selected element
  const selectedElement = elements.find(el => el.id === selectedElementId)

  useEffect(() => {
    // Load saved exercises from localStorage
    const saved = localStorage.getItem('goalkeeperExercises')
    if (saved) {
      setSavedExercises(JSON.parse(saved))
    }
  }, [])

  const handleRotationChange = (e) => {
    if (selectedElementId) {
      onElementUpdate(selectedElementId, { rotation: parseInt(e.target.value) })
    }
  }

  const handleLoad = (exercise) => {
    onExerciseNameChange(exercise.name)
    onFieldTypeChange(exercise.fieldType)
    onGoalkeeperPoseChange(exercise.goalkeeperPose)
    onElementsChange(exercise.elements || [])
  }

  const handleExportPNG = () => {
    // Will be implemented in FieldCanvas
    window.dispatchEvent(new CustomEvent('exportPNG'))
  }

  const handleExportPDF = () => {
    // Will be implemented in FieldCanvas
    window.dispatchEvent(new CustomEvent('exportPDF', { detail: { exerciseName } }))
  }

  const COLORS = [
    '#000000', '#ffffff', '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#d946ef', '#f43f5e'
  ];

  // Determine if coloring is applicable
  // Case 1: Element Selected and supports color (Line, Arrow, Text, Scribble)
  const isColorableElement = selectedElement && (
    selectedElement.type === 'line' ||
    selectedElement.type === 'arrow' ||
    selectedElement.type === 'scribble' ||
    selectedElement.type === 'text' ||
    selectedElement.tool?.includes('line') ||
    selectedElement.tool?.includes('arrow') ||
    selectedElement.tool === 'pen'
  );

  // Case 2: No element selected, but a drawing tool is active
  const isDrawingTool = !selectedElement && (
    activeTool && activeTool !== 'select' && activeTool !== 'delete' && typeof activeTool === 'string'
  );

  return (
    <div className="side-tools">
      {/* Color Selection Section */}
      {(isColorableElement || isDrawingTool) && (
        <div className="side-tools-section highlight-section">
          <h3>{isColorableElement ? 'لون العنصر' : 'لون الرسم'}</h3>
          <div className="color-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '8px', marginTop: '10px' }}>
            {COLORS.map(color => {
              // Check active color
              const isActive = isColorableElement
                ? (selectedElement.stroke === color || selectedElement.fill === color)
                : (selectedColor === color);

              return (
                <button
                  key={color}
                  onClick={() => {
                    if (isColorableElement) {
                      // Update element color
                      // Text uses fill, Lines use stroke
                      const updates = {};
                      if (selectedElement.type === 'text') {
                        updates.fill = color;
                        updates.stroke = color; // Maybe? Usually text is fill.
                      } else {
                        updates.stroke = color;
                        updates.fill = color; // For arrow heads
                      }
                      onElementUpdate(selectedElementId, updates);
                    } else {
                      // Update global brush color
                      onColorChange(color);
                    }
                  }}
                  style={{
                    width: '32px',
                    height: '32px',
                    backgroundColor: color,
                    border: isActive ? '3px solid #3b82f6' : '1px solid #ddd',
                    borderRadius: '50%',
                    cursor: 'pointer',
                    boxShadow: isActive ? '0 0 0 2px white' : 'none',
                    transform: isActive ? 'scale(1.1)' : 'scale(1)',
                    transition: 'all 0.2s'
                  }}
                  title={color}
                />
              );
            })}
          </div>
          {/* Custom Color Input */}
          <div style={{ marginTop: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <label style={{ fontSize: '13px', color: '#666' }}>مخصص:</label>
            <input
              type="color"
              value={isColorableElement ? (selectedElement.stroke || selectedElement.fill || '#000000') : selectedColor}
              onChange={(e) => {
                const color = e.target.value;
                if (isColorableElement) {
                  const updates = {};
                  if (selectedElement.type === 'text') {
                    updates.fill = color;
                  } else {
                    updates.stroke = color;
                    updates.fill = color;
                  }
                  onElementUpdate(selectedElementId, updates);
                } else {
                  onColorChange(color);
                }
              }}
              style={{ flex: 1, height: '32px', cursor: 'pointer' }}
            />
          </div>
        </div>
      )}

      {selectedElement && (
        <div className="side-tools-section highlight-section">
          <h3>تدوير العنصر</h3>

          {/* Text Content Editor */}
          {selectedElement.type === 'text' && (
            <div className="control-group" style={{ marginBottom: '16px' }}>
              <label>النص:</label>
              <textarea
                value={selectedElement.text || ''}
                onChange={(e) => onElementUpdate(selectedElementId, { text: e.target.value })}
                style={{
                  width: '100%',
                  padding: '8px',
                  borderRadius: '6px',
                  border: '1px solid #ddd',
                  minHeight: '60px',
                  marginTop: '4px',
                  fontFamily: 'inherit'
                }}
              />
            </div>
          )}

          {/* Multi-View Rotation (for characters with sprites) */}
          {selectedElement.isMultiView && selectedElement.angleImages && (
            <div className="control-group">
              <label>اتجاه الشخصية (8 اتجاهات)</label>
              <div className="flip-controls" style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                <button
                  className="flip-button"
                  onClick={() => {
                    const currentRotation = selectedElement.rotation || 0;
                    const newRotation = getNextRotationAngle(currentRotation, 'left');
                    // Calculate view index (0-7)
                    // getImageIndexByRotation returns '01' to '08' string
                    const newViewIndex = parseInt(getImageIndexByRotation(newRotation)) - 1;

                    onElementUpdate(selectedElementId, {
                      rotation: newRotation,
                      activeView: newViewIndex
                    });
                  }}
                  title="دوران يسار ↶"
                  style={{
                    flex: 1,
                    padding: '12px',
                    fontSize: '16px',
                    fontWeight: 'bold',
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    border: 'none',
                    borderRadius: '8px',
                    color: 'white',
                    cursor: 'pointer',
                    transition: 'transform 0.2s, box-shadow 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.transform = 'scale(1.05)';
                    e.target.style.boxShadow = '0 4px 12px rgba(102, 126, 234, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.transform = 'scale(1)';
                    e.target.style.boxShadow = 'none';
                  }}
                >
                  ↶ يسار
                </button>
                <button
                  className="flip-button"
                  onClick={() => {
                    const currentRotation = selectedElement.rotation || 0;
                    const newRotation = getNextRotationAngle(currentRotation, 'right');
                    // Calculate view index (0-7)
                    const newViewIndex = parseInt(getImageIndexByRotation(newRotation)) - 1;

                    onElementUpdate(selectedElementId, {
                      rotation: newRotation,
                      activeView: newViewIndex
                    });
                  }}
                  title="دوران يمين ↷"
                  style={{
                    flex: 1,
                    padding: '12px',
                    fontSize: '16px',
                    fontWeight: 'bold',
                    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                    border: 'none',
                    borderRadius: '8px',
                    color: 'white',
                    cursor: 'pointer',
                    transition: 'transform 0.2s, box-shadow 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.target.style.transform = 'scale(1.05)';
                    e.target.style.boxShadow = '0 4px 12px rgba(245, 87, 108, 0.4)';
                  }}
                  onMouseLeave={(e) => {
                    e.target.style.transform = 'scale(1)';
                    e.target.style.boxShadow = 'none';
                  }}
                >
                  يمين ↷
                </button>
              </div>
              <div style={{
                marginTop: '8px',
                padding: '8px',
                background: 'rgba(255,255,255,0.05)',
                borderRadius: '6px',
                textAlign: 'center',
                fontSize: '13px',
                color: '#aaa'
              }}>
                الزاوية: {Math.round(selectedElement.rotation || 0)}°
              </div>
            </div>
          )}

          {/* Fine Rotation Slider (360°) - Only for non-multi-view elements */}
          {!selectedElement.isMultiView && (
            <>
              <div className="control-group" style={{ marginTop: '16px' }}>
                <label>تدوير دقيق: {Math.round(selectedElement.rotation || 0)}°</label>
                <input
                  type="range"
                  min="0"
                  max="360"
                  value={selectedElement.rotation || 0}
                  onChange={(e) => {
                    onElementUpdate(selectedElementId, { rotation: parseInt(e.target.value) });
                  }}
                  className="slider"
                />
              </div>

              {/* Quick 90° Rotation */}
              <div className="flip-controls">
                <button
                  className="flip-button"
                  onClick={() => {
                    const currentRotation = selectedElement.rotation || 0;
                    onElementUpdate(selectedElementId, { rotation: currentRotation - 90 });
                  }}
                  title="دوران سريع 90° يسار"
                >
                  ↶ 90°
                </button>
                <button
                  className="flip-button"
                  onClick={() => {
                    const currentRotation = selectedElement.rotation || 0;
                    onElementUpdate(selectedElementId, { rotation: currentRotation + 90 });
                  }}
                  title="دوران سريع 90° يمين"
                >
                  ↷ 90°
                </button>
              </div>
            </>
          )}
        </div>
      )}

      <div className="side-tools-section">
        <h3>نوع الملعب</h3>
        <div className="radio-group">
          <label>
            <input
              type="radio"
              value="full"
              checked={fieldType === 'full'}
              onChange={(e) => onFieldTypeChange(e.target.value)}
            />
            ملعب كامل
          </label>
          <label>
            <input
              type="radio"
              value="half"
              checked={fieldType === 'half'}
              onChange={(e) => onFieldTypeChange(e.target.value)}
            />
            نصف ملعب
          </label>
          <label>
            <input
              type="radio"
              value="penalty"
              checked={fieldType === 'penalty'}
              onChange={(e) => onFieldTypeChange(e.target.value)}
            />
            منطقة جزاء
          </label>
          <label>
            <input
              type="radio"
              value="11meter"
              checked={fieldType === '11meter'}
              onChange={(e) => onFieldTypeChange(e.target.value)}
            />
            11 متر
          </label>
        </div>
      </div>

      <div className="side-tools-section">
        <h3>منظور العرض</h3>
        <div className="radio-group">
          <label>
            <input
              type="radio"
              value="straight"
              checked={fieldPerspective === 'straight'}
              onChange={(e) => onFieldPerspectiveChange(e.target.value)}
            />
            أمامي (Goal View)
          </label>
          <label>
            <input
              type="radio"
              value="perspective"
              checked={fieldPerspective === 'perspective'}
              onChange={(e) => onFieldPerspectiveChange(e.target.value)}
            />
            قطري (Diagonal)
          </label>
        </div>
      </div>

      <div className="side-tools-section">
        <h3>وضع الحارس</h3>
        <div className="radio-group">
          <label>
            <input
              type="radio"
              value="normal"
              checked={goalkeeperPose === 'normal'}
              onChange={(e) => onGoalkeeperPoseChange(e.target.value)}
            />
            واقف
          </label>
          <label>
            <input
              type="radio"
              value="low"
              checked={goalkeeperPose === 'low'}
              onChange={(e) => onGoalkeeperPoseChange(e.target.value)}
            />
            منخفض
          </label>
        </div>
      </div>

      <div className="side-tools-section">
        <h3>اسم التمرين</h3>
        <input
          type="text"
          value={exerciseName}
          onChange={(e) => onExerciseNameChange(e.target.value)}
          className="exercise-name-input"
        />
      </div>

      <div className="side-tools-section">
        <button onClick={handleExportPNG} className="action-button export">
          🖼️ تصدير PNG
        </button>
        <button onClick={handleExportPDF} className="action-button export">
          📄 تصدير PDF
        </button>
        <button onClick={() => {
          if (confirm('هل أنت متأكد من مسح التمرين الحالي؟')) {
            onElementsChange([])
            onExerciseNameChange('تمرين جديد')
          }
        }} className="action-button clear">
          🗑️ مسح التمرين
        </button>
      </div>

      <div className="side-tools-section">
        <h3>تمارين جاهزة</h3>
        <div className="saved-exercises">
          {sampleExercises.map(exercise => (
            <div key={exercise.id} className="exercise-item">
              <span>{exercise.name}</span>
              <button onClick={() => handleLoad(exercise)}>تحميل</button>
            </div>
          ))}
        </div>
      </div>

      <div className="side-tools-section">
        <h3>التمارين المحفوظة</h3>
        <div className="saved-exercises">
          {savedExercises.length === 0 ? (
            <p className="no-exercises">لا توجد تمارين محفوظة</p>
          ) : (
            savedExercises.map(exercise => (
              <div key={exercise.id} className="exercise-item">
                <span>{exercise.name}</span>
                <button onClick={() => handleLoad(exercise)}>تحميل</button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default SideTools

