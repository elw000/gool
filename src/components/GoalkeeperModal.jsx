import { useState } from 'react'
import './GoalkeeperModal.css'

// Organize goalkeepers by category
const GOALKEEPER_CATEGORIES = {
    'Basic position': [
        { id: '01-01-01', name: 'Normal', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-01-02', name: 'Low position', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-01-03', name: 'Space right', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-01-04', name: 'Space left', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-01-05', name: 'Distribution', colors: ['blue', 'orange', 'red', 'yellow'] },
    ],
    'Distribution': [
        { id: '01-02-01', name: 'Passing', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-02-02', name: 'Long ball', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-02-03', name: 'Side volley', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-02-04', name: 'Throwing out (short)', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-02-05', name: 'Throwing out (long)', colors: ['blue', 'orange', 'red', 'yellow'] },
    ],
    'Basic techniques': [
        { id: '01-03-01', name: 'Catching', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-03-02', name: 'Scooping', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-03-03', name: 'Diving right', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-03-04', name: 'Diving left', colors: ['blue', 'orange', 'red', 'yellow'] },
    ],
    'Saves': [
        { id: '01-04-01', name: 'Low', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-04-02', name: 'High right', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-04-03', name: 'High left', colors: ['blue', 'orange', 'red', 'yellow'] },
    ],
    'Advanced': [
        { id: '01-05-01', name: 'Diving', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-05-02', name: 'Reaction hand', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-05-03', name: 'Reaction foot', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-05-04', name: 'Block short', colors: ['blue', 'orange', 'red', 'yellow'] },
        { id: '01-05-05', name: 'Block long', colors: ['blue', 'orange', 'red', 'yellow'] },
    ],
}

function GoalkeeperModal({ isOpen, onClose, onSelect }) {
    const [selectedColor, setSelectedColor] = useState('orange')

    if (!isOpen) return null

    const handleAssetClick = (pose, color) => {
        const asset = {
            id: `${pose.id}-${color}`,
            name: pose.name,
            thumb: `/designerfiles/material/torwart/${pose.id}-${color}-thumb.png`,
            src: `/designerfiles/material/torwart/${pose.id}-${color}-thumb.png`,
            category: 'torwart',
            type: 'goalkeeper', // Fixed: was 'image'
            width: 50,
            height: 50,
            // Multi-view support
            isMultiView: true,
            angleImages: Array.from({ length: 8 }, (_, i) => {
                const idx = (i + 1).toString().padStart(2, '0');
                // Pattern: /designerfiles/material/torwart/ID-COLOR-01.png
                return `/designerfiles/material/torwart/${pose.id}-${color}-${idx}.png`;
            })
        }
        onSelect(asset)
        onClose()
    }

    return (
        <div className="goalkeeper-modal-overlay" onClick={onClose}>
            <div className="goalkeeper-modal" onClick={(e) => e.stopPropagation()}>
                <div className="goalkeeper-modal-header">
                    <h2>Goalkeeper</h2>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>

                <div className="goalkeeper-modal-body">
                    <p className="goalkeeper-info">
                        Goalkeepers are available in orange, blue, red and yellow.
                    </p>

                    {/* Color Selector */}
                    <div className="color-selector">
                        <span>Select color:</span>
                        <div className="color-buttons">
                            {['orange', 'blue', 'red', 'yellow'].map(color => (
                                <button
                                    key={color}
                                    className={`color-btn ${selectedColor === color ? 'active' : ''}`}
                                    onClick={() => setSelectedColor(color)}
                                    style={{
                                        backgroundColor:
                                            color === 'orange' ? '#ff9800' :
                                                color === 'blue' ? '#2196f3' :
                                                    color === 'red' ? '#f44336' :
                                                        '#ffeb3b'
                                    }}
                                    title={color}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Categories */}
                    {Object.entries(GOALKEEPER_CATEGORIES).map(([category, poses]) => (
                        <div key={category} className="goalkeeper-category">
                            <h3>{category}</h3>
                            <div className="goalkeeper-grid">
                                {poses.map(pose => (
                                    <div
                                        key={pose.id}
                                        className="goalkeeper-item"
                                        onClick={() => handleAssetClick(pose, selectedColor)}
                                        title={`Click to add ${pose.name}`}
                                    >
                                        <img
                                            src={`/designerfiles/material/torwart/${pose.id}-${selectedColor}-thumb.png`}
                                            alt={pose.name}
                                            loading="lazy"
                                        />
                                        <span className="goalkeeper-label">{pose.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

export default GoalkeeperModal
