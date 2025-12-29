import { useState } from 'react'
import './App.css'

function App() {
    return (
        <div className="app" style={{ padding: '20px' }}>
            <h1>🥅 Goalkeeper Training Planner</h1>
            <p>Test version - if you see this, React is working!</p>
            <div style={{
                background: '#4CAF50',
                padding: '40px',
                color: 'white',
                borderRadius: '8px',
                marginTop: '20px'
            }}>
                <h2>✅ Application is Running</h2>
                <p>This is a minimal test version to verify React is working correctly.</p>
            </div>
        </div>
    )
}

export default App
