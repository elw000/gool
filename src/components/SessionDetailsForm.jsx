import React from 'react'

const SessionDetailsForm = ({ details, onChange }) => {
    const handleChange = (field, value) => {
        onChange({ ...details, [field]: value })
    }

    const inputStyle = {
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        width: '100%',
        marginBottom: '16px'
    }

    const labelStyle = {
        fontSize: '15px',
        fontWeight: '700',
        color: '#1f2937', // Gray-800
        fontFamily: 'Cairo, sans-serif',
        marginBottom: '4px'
    }

    const fieldStyle = {
        padding: '10px 14px',
        border: '1px solid #d1d5db',
        borderRadius: '8px',
        fontSize: '15px',
        fontFamily: 'inherit',
        outline: 'none',
        transition: 'all 0.2s',
        backgroundColor: '#f9fafb',
    }

    const focusStyle = {
        borderColor: '#3b82f6',
        backgroundColor: '#ffffff',
        boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.1)'
    }

    const containerStyle = {
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        padding: '24px',
        backgroundColor: '#ffffff',
        maxWidth: '900px',
        margin: '0 auto',
        width: '100%',
        direction: 'rtl'
    }

    const metaRowStyle = {
        display: 'flex',
        gap: '20px',
        marginBottom: '16px'
    }

    return (
        <div className="session-details-form" style={containerStyle}>
            {/* Meta Group (Time & Count) - Row at Top */}
            <div style={metaRowStyle}>
                <div style={{ ...inputStyle, marginBottom: 0 }}>
                    <label style={labelStyle}>الزمن (Time)</label>
                    <input
                        type="text"
                        style={fieldStyle}
                        value={details.time || ''}
                        onChange={(e) => handleChange('time', e.target.value)}
                        placeholder="مثال: 90 دقيقة"
                    />
                </div>

                <div style={{ ...inputStyle, marginBottom: 0 }}>
                    <label style={labelStyle}>عدد الحراس (GK Count)</label>
                    <input
                        type="number"
                        style={fieldStyle}
                        value={details.gkCount || ''}
                        onChange={(e) => handleChange('gkCount', e.target.value)}
                        placeholder="مثال: 3"
                    />
                </div>
            </div>

            {/* Warm Up */}
            <div style={inputStyle}>
                <label style={labelStyle}>الإحماء (Warm-up)</label>
                <textarea
                    style={{ ...fieldStyle, minHeight: '80px', resize: 'vertical' }}
                    value={details.warmup || ''}
                    onChange={(e) => handleChange('warmup', e.target.value)}
                    placeholder="تفاصيل الإحماء..."
                />
            </div>

            {/* Preparation */}
            <div style={inputStyle}>
                <label style={labelStyle}>التمهيد (Preparation)</label>
                <textarea
                    style={{ ...fieldStyle, minHeight: '80px', resize: 'vertical' }}
                    value={details.preparation || ''}
                    onChange={(e) => handleChange('preparation', e.target.value)}
                    placeholder="الجزء التمهيدي..."
                />
            </div>

            {/* Main Part */}
            <div style={inputStyle}>
                <label style={labelStyle}>الجزء الرئيسي (Main Part)</label>
                <textarea
                    style={{ ...fieldStyle, minHeight: '120px', resize: 'vertical' }}
                    value={details.main || ''}
                    onChange={(e) => handleChange('main', e.target.value)}
                    placeholder="تفاصيل الجزء الرئيسي..."
                />
            </div>
        </div>
    )
}

export default SessionDetailsForm
