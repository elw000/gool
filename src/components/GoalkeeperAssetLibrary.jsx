import { useState } from 'react'
import { GOALKEEPER_ASSETS } from '../data/goalkeeperAssets'
import './GoalkeeperAssetLibrary.css'

/**
 * Goalkeeper Asset Library Component
 * Premium Drag-and-Drop Asset Library for Football Drill Planner
 */
function GoalkeeperAssetLibrary({ onClose, onAssetDrop, assets = GOALKEEPER_ASSETS, title = "Goalkeeper Asset Library" }) {
  const [activeTab, setActiveTab] = useState(Object.keys(assets)[0])
  const [selectedAsset, setSelectedAsset] = useState(null)
  const [hoveredAsset, setHoveredAsset] = useState(null)

  // Get categories from props
  const categories = Object.keys(assets)

  // Get assets for active tab
  const activeAssets = assets[activeTab] || []

  /**
   * Handle drag start - set data transfer with asset information
   */
  const handleDragStart = (e, asset) => {
    e.dataTransfer.effectAllowed = 'copy'
    e.dataTransfer.setData('application/json', JSON.stringify(asset))
    e.dataTransfer.setData('text/plain', asset.id)

    // Set custom drag image (optional - can use a preview)
    const dragImage = e.target.closest('.asset-card').cloneNode(true)
    dragImage.style.opacity = '0.7'
    dragImage.style.position = 'absolute'
    dragImage.style.top = '-1000px'
    dragImage.style.transform = 'rotate(5deg)'
    document.body.appendChild(dragImage)
    e.dataTransfer.setDragImage(dragImage, dragImage.offsetWidth / 2, dragImage.offsetHeight / 2)
    setTimeout(() => document.body.removeChild(dragImage), 0)

    setSelectedAsset(asset.id)
  }

  /**
   * Handle drag end - reset selection
   */
  const handleDragEnd = () => {
    // Keep selection for visual feedback
    setTimeout(() => setSelectedAsset(null), 100)
  }

  /**
   * Handle asset click - select for visual feedback
   */
  const handleAssetClick = (asset) => {
    setSelectedAsset(asset.id === selectedAsset ? null : asset.id)
  }

  /**
   * Render asset preview with image or placeholder
   */
  const renderAssetImage = (asset) => {
    // Placeholder: Use colored rectangles with icons
    // When images are available, uncomment the img tag
    return (
      <>
        <div
          className="asset-image-placeholder"
          style={{ backgroundColor: asset.color }}
        >
          <span className="asset-icon">
            {asset.category === 'Diving' ? '🥅' : asset.category === 'Distribution' ? '⚽' : '🥅'}
          </span>
        </div>
        {/* Uncomment when images are available:
        <img 
          src={asset.src} 
          alt={asset.label}
          className="asset-image"
          draggable={false}
          onError={(e) => {
            // Fallback to colored rectangle if image fails to load
            e.target.style.display = 'none'
            e.target.parentElement.querySelector('.asset-image-placeholder').style.display = 'flex'
          }}
        />
        */}
      </>
    )
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content asset-library-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{title}</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        {/* Tab Navigation */}
        <div className="tab-menu">
          {categories.map((category) => (
            <button
              key={category}
              className={`tab-button ${activeTab === category ? 'active-tab' : ''}`}
              onClick={() => {
                setActiveTab(category)
                setSelectedAsset(null) // Reset selection when switching tabs
              }}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="modal-body">
          <p className="library-description">
            Drag and drop goalkeepers onto the field. Available in orange, blue, red and yellow.
          </p>

          {/* Asset Grid - Only show active tab assets */}
          <div className="asset-grid">
            {activeAssets.map((asset) => {
              const isSelected = selectedAsset === asset.id
              const isHovered = hoveredAsset === asset.id

              return (
                <div
                  key={asset.id}
                  className={`asset-card ${isSelected ? 'selected' : ''} ${isHovered ? 'hovered' : ''}`}
                  draggable
                  onDragStart={(e) => handleDragStart(e, asset)}
                  onDragEnd={handleDragEnd}
                  onClick={() => handleAssetClick(asset)}
                  onMouseEnter={() => setHoveredAsset(asset.id)}
                  onMouseLeave={() => setHoveredAsset(null)}
                >
                  {/* Selected Checkmark */}
                  {isSelected && (
                    <div className="checkmark-icon">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                        <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  )}

                  {/* Asset Image Container */}
                  <div className="asset-image-container">
                    {renderAssetImage(asset)}
                  </div>

                  {/* Asset Label */}
                  <span className="asset-label">{asset.label}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

export default GoalkeeperAssetLibrary
