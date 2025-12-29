import {
  FaMousePointer,
  FaPencilAlt,
  FaMinus,
  FaLongArrowAltRight,
  FaFont,
  FaTrash
} from 'react-icons/fa'
import './Toolbar.css'

// SVG Icons for custom shapes
const ZigzagIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 12h16M4 12l4-4m-4 4l4 4" style={{ display: 'none' }} />
    <path d="M2 12l5-5 5 5 5-5 5 5" />
  </svg>
)
const WaveIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2 12c5-5 5-5 10 0s5 5 10 0" />
  </svg>
)
const ArcIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 18c0-8 6-12 16-12" />
  </svg>
)

const TOOLS = [
  // Row 1-2: Basic
  { id: 'select', label: 'Move/Select', icon: FaMousePointer },
  { id: 'delete', label: 'Delete', icon: FaTrash },
  { id: 'pen', label: 'Pen', icon: FaPencilAlt },
  { id: 'text', label: 'Text', icon: FaFont },

  // Row 3: Straight
  { id: 'line', label: 'Straight Line', icon: () => <span style={{ fontSize: '20px', fontWeight: 'bold' }}>─</span> },
  { id: 'arrow-straight', label: 'Straight Arrow', icon: FaLongArrowAltRight },

  // Row 4: Dashed
  { id: 'line-dashed', label: 'Dashed Line', icon: () => <span style={{ fontSize: '20px', fontWeight: 'bold', textDecoration: 'none' }}>┄</span> },
  { id: 'arrow-dashed', label: 'Dashed Arrow', icon: () => <span style={{ fontSize: '20px' }}>⇢</span> },

  // Row 5: Wavy (Sine)
  { id: 'line-wavy', label: 'Wavy Line', icon: WaveIcon },
  { id: 'arrow-wavy', label: 'Wavy Arrow', icon: () => <span style={{ display: 'flex', alignItems: 'center' }}><WaveIcon /><span style={{ fontSize: '12px', marginLeft: '-4px' }}>▶</span></span> },

  // Row 6: Zigzag
  { id: 'line-zigzag', label: 'Zigzag Line', icon: ZigzagIcon },
  { id: 'arrow-zigzag', label: 'Zigzag Arrow', icon: () => <span style={{ display: 'flex', alignItems: 'center' }}><ZigzagIcon /><span style={{ fontSize: '12px', marginLeft: '-4px' }}>▶</span></span> },

  // Row 7: Curved (Arc)
  { id: 'line-arc', label: 'Curved Line', icon: ArcIcon },
  { id: 'arrow-arc', label: 'Curved Arrow', icon: () => <span style={{ display: 'flex', alignItems: 'center' }}><ArcIcon /><span style={{ fontSize: '12px', marginLeft: '-4px' }}>▶</span></span> },

  // Undo/Redo (actions, not tools, but kept in array if logic requires it, 
  // though Toolbar.jsx seems to handle them separately via props usually? 
  // Wait, the previous code had them. But they are actions.
  // The user image shows Undo/Redo at the bottom.
  // The current Toolbar component renders TOOLS.
  // We should keep them as 'buttons' but they might trigger onUndo/onRedo.
  // Current implementation: onToolSelect is called. Toolbar usage in App.jsx sets activeToolId.
  // Undo/Redo should be separate buttons or intercepted.
  // Previous code had 'arrow-double' which seemed to be tool IDs.
  // Let's remove them from TOOLS and render them separately at bottom.
]

function Toolbar({
  selectedTool,
  onToolSelect,
  onUndo,
  onRedo,
  canUndo,
  canRedo
}) {
  const renderToolButton = (tool) => {
    const isActive = selectedTool === tool.id
    const IconComponent = typeof tool.icon === 'function' ? tool.icon : null
    const isEmoji = typeof tool.icon === 'string'

    return (
      <button
        key={tool.id}
        className={`toolbar-btn ${isActive ? 'active' : ''}`}
        onClick={() => onToolSelect(tool.id)}
        title={tool.label}
      >
        {IconComponent ? (
          <IconComponent className="tool-icon" />
        ) : (
          <span className="tool-emoji">{tool.icon}</span>
        )}
      </button>
    )
  }

  return (
    <div className="toolbar">
      {TOOLS.map(renderToolButton)}

      <div className="toolbar-separator" />

      <button
        className="toolbar-btn"
        onClick={onUndo}
        disabled={!canUndo}
        title="Undo"
      >
        <span className="tool-emoji">↶</span>
      </button>
      <button
        className="toolbar-btn"
        onClick={onRedo}
        disabled={!canRedo}
        title="Redo"
      >
        <span className="tool-emoji">↷</span>
      </button>
    </div>
  )
}

export default Toolbar
