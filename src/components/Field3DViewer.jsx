import { Canvas } from '@react-three/fiber'
import { OrbitControls, useGLTF, Environment } from '@react-three/drei'
import { Suspense } from 'react'
import './Field3DViewer.css'

/**
 * Component to load and display the 3D football field model
 */
function FieldModel({ modelPath }) {
    const { scene } = useGLTF(modelPath)

    return (
        <primitive
            object={scene}
            scale={1}
            position={[0, 0, 0]}
        />
    )
}

/**
 * 3D Field Viewer using Three.js
 * Displays GLB model as background for the training planner
 */
function Field3DViewer({ fieldType = 'low-poly' }) {
    // Choose model based on field type
    const modelPath = fieldType === 'chelsea'
        ? '/assets/cheltenham_football_pitch.glb'
        : '/assets/soccer_field_lowpoly.glb'

    return (
        <div className="field-3d-viewer">
            <Canvas
                camera={{
                    position: [0, 50, 80], // Camera above and behind the goal
                    fov: 45,
                    near: 0.1,
                    far: 1000
                }}
                shadows
            >
                {/* Lighting */}
                <ambientLight intensity={0.6} />
                <directionalLight
                    position={[10, 20, 10]}
                    intensity={0.8}
                    castShadow
                    shadow-mapSize-width={2048}
                    shadow-mapSize-height={2048}
                />

                {/* Environment for realistic lighting */}
                <Environment preset="sunset" />

                {/* Load the 3D Field Model */}
                <Suspense fallback={null}>
                    <FieldModel modelPath={modelPath} />
                </Suspense>

                {/* Camera Controls - allow user to rotate/zoom */}
                <OrbitControls
                    enablePan={true}
                    enableZoom={true}
                    enableRotate={true}
                    maxPolarAngle={Math.PI / 2} // Don't go below ground
                    minDistance={20}
                    maxDistance={200}
                />
            </Canvas>

            {/* Loading overlay */}
            <div className="loading-overlay">
                <div className="spinner"></div>
                <p>جاري تحميل الملعب...</p>
            </div>
        </div>
    )
}

// Preload models for better performance
useGLTF.preload('/assets/soccer_field_lowpoly.glb')
useGLTF.preload('/assets/cheltenham_football_pitch.glb')

export default Field3DViewer
