import React, { useState, useMemo } from 'react'
import './GoalkeeperModal.css' // We can reuse the CSS or rename it to GenericAssetModal.css later

function GenericAssetModal({
    isOpen,
    onClose,
    onSelect,
    title,
    assetsData, // Expects { categoryName: [items] } or just flat list to automatically categorised? 
    // Better: Pass pre-categorized structure: { 'Category A': [items], ... }
    showColorSelector = false,
    initialColor = 'orange',
    availableColors = ['orange', 'blue', 'red', 'yellow'],
    infoText = ''
}) {
    const [selectedColor, setSelectedColor] = useState(initialColor)

    if (!isOpen) return null

    // Filter items based on selected color if color selector is active
    // AND if the item actually has color variations (checked via ID or property)
    // For simplicity, we assume if showColorSelector is true, items have color suffixes in IDs like '-blue'
    // OR we just pass the base items and apply color logic on click?
    // Let's adopt the GoalkeeperModal logic: 
    // The "poses" passed in are "base" definitions. 
    // The actual ID is constructed on click: `${pose.id}-${selectedColor}`

    // BUT the ASSETS data for 'gegner' has full IDs like '03-04-01-blue-01'.
    // We need to pass "Base Items" to this modal.
    // So the transformation logic must happen BEFORE passing data here.

    const handleItemClick = (item) => {
        // Construct final asset
        const asset = { ...item };

        // If color selector is active, we might need to swap the ID/Src
        if (showColorSelector) {
            // Check if item has color placeholder or logic
            // In GoalkeeperModal: id = `01-01-01`, selectedColor='blue' -> `01-01-01-blue`
            // We need to know how to construct the final ID.

            // Allow item to define a "makeId(color)" function? Or just use convention.
            // Let's use a convention: if item.baseId exists, use `${item.baseId}-${selectedColor}`
            // Else if item.id has 'COLOR' placeholder?

            // Simpler: The caller processes the list.
            // The list displayed depends on selectedColor?
            // In GK modal, the THUMBNAIL changes based on color.
            // So the items passed to categories must be smart.

            // Let's stick to the GK Modal pattern:
            // The item has an ID. The image source uses `selectedColor`.
            // But for 'Gegner', we have discrete items for each color in the raw data.
            // We should De-duplicate them into base items.
        }

        // Logic for selection
        // If showColorSelector is true, we assume we need to modify the asset ID/Src
        if (showColorSelector) {
            // We need to find the variant that matches the color.
            // OR assume a naming convention.
            // Let's assume the caller handles the "getAssetForColor" logic?
            // No, the modal UI needs to show the correct thumbnail.

            // Proposed Contract:
            // item.getThumb(color) -> returns URL
            // item.getId(color) -> returns ID
        }

        // Actually, let's keep it simple.
        // We pass "Display Items".
        // A Display Item has: name, getThumb(color), getId(color).

        // If showColorSelector is false, getThumb and getId just return static values.

        const finalAsset = {
            ...asset,
            id: item.getId ? item.getId(selectedColor) : item.id,
            src: item.getSrc ? item.getSrc(selectedColor) : item.src,
            thumb: item.getThumb ? item.getThumb(selectedColor) : item.thumb,
            // Generate multi-view angles if supported
            angleImages: item.getAngleImages ? item.getAngleImages(selectedColor) : item.angleImages || [],
            // Keep other props
        };

        onSelect(finalAsset);
        onClose();
    }

    return (
        <div className="goalkeeper-modal-overlay" onClick={onClose}>
            <div className="goalkeeper-modal" onClick={(e) => e.stopPropagation()}>
                <div className="goalkeeper-modal-header">
                    <h2>{title}</h2>
                    <button className="close-btn" onClick={onClose}>×</button>
                </div>

                <div className="goalkeeper-modal-body">
                    {infoText && (
                        <p className="goalkeeper-info">
                            {infoText}
                        </p>
                    )}

                    {/* Color Selector */}
                    {showColorSelector && (
                        <div className="color-selector">
                            <span>Select color:</span>
                            <div className="color-buttons">
                                {availableColors.map(color => (
                                    <button
                                        key={color}
                                        className={`color-btn ${selectedColor === color ? 'active' : ''}`}
                                        onClick={() => setSelectedColor(color)}
                                        style={{
                                            backgroundColor:
                                                color === 'orange' ? '#ff9800' :
                                                    color === 'blue' ? '#2196f3' :
                                                        color === 'red' ? '#f44336' :
                                                            color === 'yellow' ? '#ffeb3b' :
                                                                color === 'black' ? '#000000' :
                                                                    color === 'white' ? '#ffffff' : color
                                        }}
                                        title={color}
                                    />
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Categories */}
                    {Object.entries(assetsData).map(([category, items]) => (
                        <div key={category} className="goalkeeper-category">
                            <h3>{category}</h3>
                            <div className="goalkeeper-grid">
                                {items.map(item => (
                                    <div
                                        key={item.uniqueKey || item.id}
                                        className="goalkeeper-item"
                                        onClick={() => handleItemClick(item)}
                                        title={item.name}
                                    >
                                        <img
                                            src={item.getThumb ? item.getThumb(selectedColor) : item.thumb}
                                            alt={item.name}
                                            loading="lazy"
                                        />
                                        <span className="goalkeeper-label" dangerouslySetInnerHTML={{ __html: item.name }} />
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

export default GenericAssetModal
