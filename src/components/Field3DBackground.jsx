import { Canvas } from '@react-three/fiber'
import { useGLTF, Html, useProgress } from '@react-three/drei'
import { Suspense, useRef, useEffect } from 'react'
import './Field3DBackground.css'

/**
 * Loading progress component
 */
function Loader() {
    const { progress } = useProgress()
    return (
        <Html center>
            <div className="loader-container">
                <div className="loader-spinner"></div>
                <div className="loader-text">
                    {progress.toFixed(0)}% جاري تحميل الملعب...
                </div>
            </div>
        </Html>
    )
}

/**
 * Component to load and display the 3D football field model as background
 */
function FieldModel({ modelPath }) {
    const modelRef = useRef()
    const { scene } = useGLTF(modelPath)

    useEffect(() => {
        if (modelRef.current) {
            // Adjust model position/rotation if needed
            modelRef.current.rotation.x = 0
            modelRef.current.rotation.y = 0
            modelRef.current.rotation.z = 0
        }
    }, [scene])

    return (
        <primitive
            ref={modelRef}
            object={scene}
            scale={0.5}
            position={[0, -2, 0]}
        />
    )
}

/**
 * 3D Field Background - sits behind the 2D Konva canvas
 * Provides a realistic 3D field view with broadcast camera angle
 */
function Field3DBackground({ fieldType = 'low-poly', show3D = true }) {
    if (!show3D) return null

    // Choose model based on field type  
    const modelPath = '/assets/soccer_field_lowpoly.glb'

    return (
        <div className="field-3d-background">
            <Canvas
                gl={{ alpha: true }}
                camera={{
                    position: [0, 25, 35], // Broadcast view - higher and closer
                    fov: 40, // Less distortion for better 2D alignment
                    near: 0.1,
                    far: 1000
                }}
            >
                {/* Lighting - enhanced for better visibility */}
                <ambientLight intensity={0.9} />
                <directionalLight
                    position={[10, 20, 10]}
                    intensity={1.2}
                    castShadow
                />
                <hemisphereLight
                    skyColor="#87CEEB"
                    groundColor="#4CAF50"
                    intensity={0.6}
                />

                {/* Load the 3D Field Model with loading indicator */}
                <Suspense fallback={<Loader />}>
                    <FieldModel modelPath={modelPath} />
                </Suspense>

                {/* No OrbitControls - Fixed camera for consistency */}
            </Canvas>
        </div>
    )
}

import { getAssetPath } from '../utils/pathUtils'

// ... (existing imports, but wait, need to add import at top)

// Preload model
useGLTF.preload('/assets/soccer_field_lowpoly.glb')

export default Field3DBackground
