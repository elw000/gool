/**
 * Rotation Utilities for Multi-Angle Character Display
 * Maps rotation angles to sprite image indices
 */

/**
 * Get image index based on rotation angle
 * 4 angles: Front (01), Right (02), Left (03), Back (04)
 * @param {number} rotation - Rotation angle in degrees
 * @returns {string} Image index ('01', '02', '03', '04')
 */
export function getImageIndexByRotation(rotation) {
    // Normalize rotation to 0-360
    const normalizedRotation = ((rotation % 360) + 360) % 360;

    // Map rotation to 8 segments (45° each)
    // 0° (Front) is index 01
    // 0° is centered at segment 1: [-22.5, 22.5]
    // Formula: Math.round(rotation / 45) % 8 + 1

    const segment = Math.round(normalizedRotation / 45);
    // segment 0 -> 0° -> 01
    // segment 1 -> 45° -> 02
    // ...
    // segment 8 -> 360° -> 0 (mod 8) -> 01

    const index = (segment % 8) + 1;

    // Pad with leading zero
    return index.toString().padStart(2, '0');
}

/**
 * Get the next rotation angle for cycling through views
 * @param {number} currentRotation - Current rotation angle
 * @param {string} direction - 'left' or 'right'
 * @returns {number} New rotation angle
 */
export function getNextRotationAngle(currentRotation, direction) {
    const normalizedRotation = ((currentRotation % 360) + 360) % 360;

    if (direction === 'left') {
        // Rotate counter-clockwise by 45 degrees
        return (normalizedRotation - 45 + 360) % 360;
    } else {
        // Rotate clockwise by 45 degrees  
        return (normalizedRotation + 45) % 360;
    }
}

/**
 * Build image path for multi-angle character
 * @param {object} options - Image path options
 * @param {string} options.basePath - Base path (e.g., '/designerfiles/torwart/')
 * @param {string} options.category - Category code (e.g., '01')
 * @param {string} options.pose - Pose code (e.g., '01')
 * @param {string} options.angle - Angle code (e.g., '01', '02', '03', '04')
 * @param {string} options.color - Color (e.g., 'orange', 'blue', 'red', 'yellow')
 * @param {string} options.type - File type suffix (e.g., 'thumb')
 * @returns {string} Full image path
 */
export function buildImagePath({ basePath, category, pose, angle, color, type = 'thumb' }) {
    return `${basePath}${category}-${pose}-${angle}-${color}-${type}.png`;
}

/**
 * Create multi-view image array for an element
 * @param {object} options - Same as buildImagePath but without angle
 * @returns {Array<string>} Array of 4 image paths
 */
export function createMultiViewImages(options) {
    const angles = ['01', '02', '03', '04'];
    return angles.map(angle => buildImagePath({ ...options, angle }));
}
