import React from 'react';

export const GlassCard = ({ children, className = '' }) => {
    return (
        <div className={`bg-glass-panel backdrop-blur-md border border-white/5 shadow-2xl rounded-xl ${className}`}>
            {children}
        </div>
    );
};
