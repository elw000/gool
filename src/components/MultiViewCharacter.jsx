import React, { useState, useEffect } from 'react';
import { Group, Image as KonvaImage } from 'react-konva';

/**
 * Multi-View Character Component
 * Displays character sprites without rotation - sprite changes based on activeView index
 */
function MultiViewCharacter({ element, commonProps }) {
  // Use activeView directly (0=front, 1=right, 2=left, 3=back)
  const activeView = element.activeView || 0;

  // Get the correct image path directly from activeView
  const imageSrc = element.angleImages && element.angleImages[activeView]
    ? element.angleImages[activeView]
    : element.src || element.thumb;

  // Custom image loading hook
  const [image, setImage] = useState(null);

  useEffect(() => {
    if (!imageSrc) return;

    const img = new Image();
    img.onload = () => {
      setImage(img);
    };
    img.onerror = (err) => {
      console.error('Failed to load image:', imageSrc, err);
    };
    img.src = imageSrc;

    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [imageSrc]);

  // Remove rotation from commonProps for multi-view elements
  const { rotation, ...propsWithoutRotation } = commonProps;

  return (
    <Group
      {...propsWithoutRotation}
      rotation={0}
      offsetX={(element.width || 30) / 2}
      offsetY={(element.height || 40) / 2}
    >
      {image && (
        <KonvaImage
          image={image}
          x={0}
          y={0}
          width={element.width || 30}
          height={element.height || 40}
          offsetX={(element.width || 30) / 2}
          offsetY={(element.height || 40) / 2}
        />
      )}
    </Group>
  );
}

export default MultiViewCharacter;
