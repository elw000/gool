import './Header.css'

function Header({ exerciseName, onShare, onNew, onLoad, onSave }) {
  return (
    <header className="app-header">
      <div className="header-left">
        <h1>Modern Goalkeeper M.S</h1>
      </div>
      <div className="header-center">
        <span className="exercise-title">{exerciseName || 'New Exercise'}</span>
      </div>
      <div className="header-right">
        <button className="header-btn share" onClick={() => onShare({ full: false, type: 'png' })} title="Export Field Only (PNG)">
          🖼️ Field (PNG)
        </button>
        <button className="header-btn share" onClick={() => onShare({ full: false, type: 'pdf' })} title="Export Field Only (PDF)">
          📄 Field (PDF)
        </button>
        <button className="header-btn share" onClick={() => onShare({ full: true, type: 'png' })} title="Export Full Plan (PNG)">
          🖼️ Full (PNG)
        </button>
        <button className="header-btn share" onClick={() => onShare({ full: true, type: 'pdf' })} title="Export Full Plan (PDF)">
          📄 Full (PDF)
        </button>
        <button className="header-btn new" onClick={onNew} title="Create new plan">
          ➕ New graphic
        </button>
        <button className="header-btn load" onClick={onLoad} title="Load saved plan">
          📂 Load graphic
        </button>
        <button className="header-btn save" onClick={onSave} title="Save current plan">
          💾 Save
        </button>
      </div>
    </header>
  )
}

export default Header
