import { useState } from 'react'
import { ASSETS } from '../data/asset_definitions'
import GenericAssetModal from './GenericAssetModal'
import './TopAssetBar.css'
// Note: We're reusing GoalkeeperModal.css for styling as requested
import './GoalkeeperModal.css'


const CATEGORIES = [
    { id: 'torwart', label: 'حارس المرمى', color: '#ff9800' },
    { id: 'gegner', label: 'المنافس', color: '#f44336' },
    { id: 'material', label: 'الأدوات', color: '#4caf50' },
]

function TopAssetBar({
    onAssetSelect,
    fieldType,
    onFieldTypeChange,
    fieldPerspective,
    onFieldPerspectiveChange
}) {
    // Modal State
    const [modalConfig, setModalConfig] = useState({
        isOpen: false,
        title: '',
        assetsData: {},
        showColorSelector: false,
        availableColors: [],
        infoText: ''
    })

    // Helper to process assets into modal format
    const openCategoryModal = (category) => {
        let title = category.label;
        let assetsData = {};
        let showColorSelector = false;
        let availableColors = ['orange', 'blue', 'red', 'yellow'];
        let infoText = '';

        if (category.id === 'torwart') {
            // Use existing Goalkeeper Logic (mapped manually for now or use same consistent logic)
            // Recreating the manual categorization from GoalkeeperModal here for consistency
            assetsData = {
                'Basic position': [
                    { id: '01-01-01', name: 'Normal' },
                    { id: '01-01-02', name: 'Low position' },
                    { id: '01-01-03', name: 'Space right' },
                    { id: '01-01-04', name: 'Space left' },
                    { id: '01-01-05', name: 'Distribution' },
                ],
                'Distribution': [
                    { id: '01-02-01', name: 'Passing' },
                    { id: '01-02-02', name: 'Long ball' },
                    { id: '01-02-03', name: 'Side volley' },
                    { id: '01-02-04', name: 'Throwing out (short)' },
                    { id: '01-02-05', name: 'Throwing out (long)' },
                ],
                'Basic techniques': [
                    { id: '01-03-01', name: 'Catching' },
                    { id: '01-03-02', name: 'Scooping' },
                    { id: '01-03-03', name: 'Diving right' },
                    { id: '01-03-04', name: 'Diving left' },
                ],
                'Saves': [
                    { id: '01-04-01', name: 'Low' },
                    { id: '01-04-02', name: 'High right' },
                    { id: '01-04-03', name: 'High left' },
                ],
                'Advanced': [
                    { id: '01-05-01', name: 'Diving' },
                    { id: '01-05-02', name: 'Reaction hand' },
                    { id: '01-05-03', name: 'Reaction foot' },
                    { id: '01-05-04', name: 'Block short' },
                    { id: '01-05-05', name: 'Block long' },
                ]
            };

            // Transform items to have getThumb/getId
            Object.keys(assetsData).forEach(key => {
                assetsData[key] = assetsData[key].map(item => ({
                    ...item,
                    category: 'torwart',
                    type: 'goalkeeper', // Important for drag/rendering
                    uniqueKey: item.id,
                    getThumb: (color) => `/designerfiles/material/torwart/${item.id}-${color}-thumb.png`,
                    getSrc: (color) => `/designerfiles/material/torwart/${item.id}-${color}-thumb.png`, // Thumb only?
                    getId: (color) => `${item.id}-${color}`,
                    // Multi-view logic
                    isMultiView: true,
                    getAngleImages: (color) => Array.from({ length: 8 }, (_, i) => {
                        const idx = (i + 1).toString().padStart(2, '0');
                        return `/designerfiles/material/torwart/${item.id}-${color}-${idx}.png`;
                    })
                }))
            });
            showColorSelector = true;
            infoText = 'Goalkeepers are available in orange, blue, red and yellow.';

        } else if (category.id === 'gegner') {
            // Opponent Logic
            // Raw data has items like: { id: "03-04-01-blue-01", name: "Passen" ... }
            // We need to group by "Base ID" (ignoring color)
            // Regex to match base: (03-\d+-\d+)

            const rawItems = ASSETS['gegner'] || [];
            const grouped = {};

            rawItems.forEach(item => {
                // Extract base ID. Format: 03-04-01-blue-01 -> Base: 03-04-01
                const match = item.id.match(/^(\d+-\d+-\d+)/);
                if (match) {
                    const baseId = match[1];
                    if (!grouped[baseId]) {
                        grouped[baseId] = {
                            baseId: baseId,
                            name: item.name,
                            // Store one example for static props
                        };
                    }
                }
            });

            // Flatten to array
            const uniqueItems = Object.values(grouped).map(g => ({
                ...g,
                category: 'gegner',
                type: 'player', // Treat as player
                uniqueKey: g.baseId,
                getThumb: (color) => `/designerfiles/material/gegner/${g.baseId}-${color}-thumb.png`,
                getSrc: (color) => `/designerfiles/material/gegner/${g.baseId}-${color}-thumb.png`,
                getId: (color) => `${g.baseId}-${color}-01`, // Reconstruct rough ID or usage pattern
                isMultiView: true,
                getAngleImages: (color) => Array.from({ length: 8 }, (_, i) => {
                    const idx = (i + 1).toString().padStart(2, '0');
                    return `/designerfiles/material/gegner/${g.baseId}-${color}-${idx}.png`;
                })
            }));

            assetsData = {
                'Positions & Actions': uniqueItems
            };
            showColorSelector = true; // They have colors!
            infoText = 'Opponents are available in orange, blue, red and yellow.';

        } else if (category.id === 'trainer') {
            const rawItems = ASSETS['trainer'] || [];
            // Trainers seem unique.
            assetsData = {
                'Actions': rawItems.map(item => ({
                    ...item,
                    type: 'coach',
                    uniqueKey: item.id,
                    getThumb: () => item.thumb,
                    getSrc: () => item.thumb,
                    getId: () => item.id,
                    isMultiView: true,
                    getAngleImages: () => Array.from({ length: 8 }, (_, i) => {
                        const idx = (i + 1).toString().padStart(2, '0');
                        // Extract base ID (e.g., 02-01-01 from 02-01-01-01)
                        const parts = item.id.split('-');
                        const base = parts.slice(0, 3).join('-');
                        return `/designerfiles/material/trainer/${base}-${idx}.png`;
                    })
                }))
            };
            showColorSelector = false;
        } else if (category.id === 'material') {
            const rawItems = ASSETS['material'] || [];
            // Categorize loosely? Or just "All"
            // Some have colors. Group "Markierungsteller" (Cones) together?
            // IDs: 04-08-blue, 04-08-red...

            // Simple grouping: Check names or ID prefixes?
            // "Markierungsteller" -> Cones
            // "Hürde" -> Hurdles
            // "Tor" -> Goals
            // Else -> Other

            const categories = {
                'Cones': [],
                'Hurdles': [],
                'Goals & Balls': [],
                'Training Aids': []
            };

            // Keep track of added base IDs to de-duplicate colors if we want a selector?
            // TopAssetBar for material: user screenshot didn't show color selector.
            // Usually material color is fixed per item OR separate items.
            // Given "04-08-blue" is a separate item in the list...
            // Let's just list them all for now to be safe, or group by type.

            rawItems.forEach(item => {
                const name = item.name.toLowerCase();
                // Wrap item to match interface
                const wrapped = {
                    ...item,
                    type: 'equipment',
                    uniqueKey: item.id,
                    getThumb: () => item.thumb,
                    getSrc: () => item.thumb,
                    getId: () => item.id
                };

                if (name.includes('markierung') || name.includes('pylone')) {
                    categories['Cones'].push(wrapped);
                } else if (name.includes('hürde') || name.includes('stange')) {
                    categories['Hurdles'].push(wrapped);
                } else if (name.includes('tor') || name.includes('ball') || name.includes('korb')) {
                    categories['Goals & Balls'].push(wrapped);
                } else {
                    categories['Training Aids'].push(wrapped);
                }
            });

            // Filter empty categories
            assetsData = {};
            Object.keys(categories).forEach(k => {
                if (categories[k].length > 0) assetsData[k] = categories[k];
            });

            showColorSelector = false; // Material colors are specific items usually
        } else if (category.id === 'field') {
            // Field Modal
            assetsData = {
                'Standard (2D)': [
                    { id: 'full', name: 'Full Pitch', thumb: '/designerfiles/fields/full.jpg' },
                    { id: 'half', name: 'Half Pitch', thumb: '/designerfiles/fields/half.jpg' },
                    { id: 'penalty', name: 'Penalty Area', thumb: '/designerfiles/fields/16er.jpg' },
                    { id: '11meter', name: '11 Meter', thumb: '/designerfiles/fields/11er.jpg' },
                ],
                'Perspective (3D)': [
                    { id: 'full-pers', name: 'Full Pitch', thumb: '/designerfiles/fields/full-pers.jpg' },
                    { id: 'half-pers', name: 'Half Pitch', thumb: '/designerfiles/fields/half-pers.jpg' },
                    { id: 'penalty-pers', name: 'Penalty Area', thumb: '/designerfiles/fields/16er-pers.jpg' },
                    { id: '11meter-pers', name: '11 Meter', thumb: '/designerfiles/fields/11er-pers.jpg' },
                ]
            };

            // Wrapper
            Object.keys(assetsData).forEach(key => {
                assetsData[key] = assetsData[key].map(item => ({
                    ...item,
                    type: 'field', // Custom type
                    uniqueKey: item.id,
                    // Field logic uses 'onFieldTypeChange' not standard 'onSelect' for assets
                    // We need to handle this in onSelect
                    fieldProp: { type: item.id.replace('-pers', ''), perspective: item.id.includes('pers') ? 'perspective' : 'straight' },
                    getThumb: () => item.thumb,
                    getSrc: () => item.thumb, // Not used for field
                    getId: () => item.id
                }))
            });
            showColorSelector = false;
        }

        setModalConfig({
            isOpen: true,
            title: category.label,
            assetsData,
            showColorSelector,
            availableColors,
            infoText
        });
    }


    // Extended Categories Definition for UI
    const MAIN_CATEGORIES = [
        {
            id: 'field',
            label: 'Pitch',
            arLabel: 'الملعب',
            color: '#4CAF50',
            thumb: '/designerfiles/fields/full.jpg'
        },
        {
            id: 'torwart',
            label: 'Goalkeeper',
            arLabel: 'حارس المرمى',
            color: '#ff9800',
            thumb: '/designerfiles/material/torwart/01-01-01-blue-thumb.png'
        },
        {
            id: 'trainer',
            label: 'Coach',
            arLabel: 'المدرب',
            color: '#000000',
            thumb: '/designerfiles/material/trainer/02-02-01-thumb.png'
        },
        {
            id: 'gegner',
            label: 'Opponent',
            arLabel: 'المنافس / اللاعبين',
            color: '#f44336',
            thumb: '/designerfiles/material/gegner/03-04-01-red-thumb.png'
        },
        {
            id: 'material',
            label: 'Equipment',
            arLabel: 'الأدوات',
            color: '#2196f3',
            thumb: '/designerfiles/material/material/h-yellow-thumb.png'
        },
    ]

    const handleModalSelect = (item) => {
        // Special Case: Field
        if (item.type === 'field') {
            onFieldTypeChange(item.fieldProp.type);
            onFieldPerspectiveChange(item.fieldProp.perspective);
            return;
        }

        // Standard Asset
        // Need to construct the object expected by onAssetSelect (FieldCanvasAdvanced handles it)
        const finalAsset = {
            id: item.id,
            type: item.type,
            name: item.name,
            src: item.src,
            thumb: item.thumb,
            category: item.category,
            // Multi-view
            isMultiView: item.isMultiView,
            angleImages: item.isMultiView && item.getAngleImages ? item.getAngleImages(item.id.split('-').pop() || 'orange') : [] // Helper needed?
            // Wait, getId(color) returns full ID e.g. 01-01-01-blue
            // getAngleImages(color) returns array
        };

        // If we used the color selector, we need to make sure image arrays match that color.
        // In GenericAssetModal, handleItemClick calls onSelect with the *processed* item.
        // The processed item already has id, src, thumb based on color.

        // We just need to make sure 'angleImages' is also generated correctly if missing.
        if (item.isMultiView && !item.angleImages) {
            // item.getAngleImages is a function we defined in transformer.
            // We need to pass the *selected color* to it.
            // But GenericAssetModal calls onSelect(finalAsset).
            // finalizedAsset has id (with color), src (with color).
            // Does it have angleImages?
            // GenericAssetModal: `onSelect(finalAsset)`.
            // `finalAsset` in GenericAssetModal is `{ ...item, id: ..., src: ... }`
            // It does NOT auto-call `getAngleImages` because we didn't add it to the generic logic.

            // FIX: We should add `angleImages: item.getAngleImages ? item.getAngleImages(selectedColor) : []` in GenericAssetModal.
            // OR we do it here.
            // We can't do it here easily because we don't know the selectedColor (it's internal to Modal).
            // SO we must update GenericAssetModal to handle `getAngleImages`.
        }

        onAssetSelect(item);
    }

    return (
        <>
            <div className="top-asset-bar">
                <div className="category-overview">
                    {MAIN_CATEGORIES.map(cat => (
                        <div
                            key={cat.id}
                            className="category-card"
                            onClick={() => openCategoryModal(cat)}
                            style={{ borderColor: cat.color }}
                        >
                            <div className="category-card-thumb">
                                <img src={cat.thumb} alt={cat.label} loading="lazy" />
                            </div>
                            <div className="category-card-label" style={{ backgroundColor: cat.color }}>
                                {cat.label}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <GenericAssetModal
                isOpen={modalConfig.isOpen}
                onClose={() => setModalConfig(prev => ({ ...prev, isOpen: false }))}
                title={modalConfig.title}
                assetsData={modalConfig.assetsData}
                showColorSelector={modalConfig.showColorSelector}
                availableColors={modalConfig.availableColors}
                infoText={modalConfig.infoText}
                onSelect={handleModalSelect}
            />
        </>
    )
}

export default TopAssetBar
