import React, { useState, useEffect } from 'react';
import { X, Save, FolderOpen, Download, FileImage, FileText, Trash2 } from 'lucide-react';
import { GlassCard } from './ui/GlassCard';

export function SettingsModal({
    isOpen,
    onClose,
    elements,
    onLoadElements,
    exerciseName,
    onExerciseNameChange
}) {
    const [savedExercises, setSavedExercises] = useState([]);

    useEffect(() => {
        if (isOpen) {
            loadSavedExercises();
        }
    }, [isOpen]);

    const loadSavedExercises = () => {
        const saves = [];
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key.startsWith('keeperai_exercise_')) {
                try {
                    const data = JSON.parse(localStorage.getItem(key));
                    saves.push({ key, ...data });
                } catch (e) {
                    console.error('Failed to parse exercise:', key);
                }
            }
        }
        setSavedExercises(saves.sort((a, b) => b.timestamp - a.timestamp));
    };

    const handleSave = () => {
        if (!exerciseName.trim()) {
            alert('Please enter an exercise name');
            return;
        }
        const data = {
            name: exerciseName,
            timestamp: Date.now(),
            elements: elements
        };
        localStorage.setItem(`keeperai_exercise_${exerciseName}`, JSON.stringify(data));
        loadSavedExercises();
        alert('Exercise saved successfully!');
    };

    const handleLoad = (exercise) => {
        if (confirm(`Load exercise "${exercise.name}"? Current canvas will be replaced.`)) {
            onExerciseNameChange(exercise.name);
            onLoadElements(exercise.elements);
            onClose();
        }
    };

    const handleDeleteSave = (key) => {
        if (confirm('Delete this saved exercise?')) {
            localStorage.removeItem(key);
            loadSavedExercises();
        }
    };

    const handleExportPNG = () => {
        window.dispatchEvent(new CustomEvent('exportPNG'));
        onClose();
    };

    const handleExportPDF = () => {
        window.dispatchEvent(new CustomEvent('exportPDF', { detail: { exerciseName } }));
        onClose();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="relative w-full max-w-2xl animate-in fade-in zoom-in duration-200">
                <GlassCard className="p-0 overflow-hidden shadow-2xl border-white/10">
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-white/10 bg-white/5">
                        <h2 className="text-xl font-display font-bold text-white tracking-widest uppercase">
                            Mission Control <span className="text-cyber-green">// Settings</span>
                        </h2>
                        <button
                            onClick={onClose}
                            className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="divide-y divide-white/5">
                        {/* Section: Project Info */}
                        <div className="p-6 space-y-4">
                            <label className="text-xs font-mono uppercase text-cyber-green tracking-wider font-bold">
                                Exercise Identifier
                            </label>
                            <div className="flex gap-4">
                                <input
                                    type="text"
                                    value={exerciseName}
                                    onChange={(e) => onExerciseNameChange(e.target.value)}
                                    placeholder="Enter exercise name..."
                                    className="flex-1 bg-black/30 border border-white/10 rounded-lg px-4 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-cyber-green/50 transition-colors font-mono"
                                />
                                <button
                                    onClick={handleSave}
                                    className="px-6 py-2 bg-cyber-green/10 border border-cyber-green/30 text-cyber-green hover:bg-cyber-green/20 rounded-lg flex items-center gap-2 font-mono text-sm uppercase transition-all"
                                >
                                    <Save className="w-4 h-4" /> Save
                                </button>
                            </div>
                        </div>

                        {/* Section: Exports */}
                        <div className="p-6 space-y-4">
                            <label className="text-xs font-mono uppercase text-hologram-blue tracking-wider font-bold">
                                Data Export
                            </label>
                            <div className="grid grid-cols-2 gap-4">
                                <button
                                    onClick={handleExportPNG}
                                    className="flex items-center justify-center gap-3 p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all group"
                                >
                                    <div className="p-2 bg-black/30 rounded-lg group-hover:bg-black/50 transition-colors">
                                        <FileImage className="w-5 h-5 text-purple-400" />
                                    </div>
                                    <div className="text-left">
                                        <div className="text-sm font-bold text-white">Export PNG</div>
                                        <div className="text-xs text-gray-500 font-mono">High-Res Image</div>
                                    </div>
                                </button>

                                <button
                                    onClick={handleExportPDF}
                                    className="flex items-center justify-center gap-3 p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all group"
                                >
                                    <div className="p-2 bg-black/30 rounded-lg group-hover:bg-black/50 transition-colors">
                                        <FileText className="w-5 h-5 text-orange-400" />
                                    </div>
                                    <div className="text-left">
                                        <div className="text-sm font-bold text-white">Export PDF</div>
                                        <div className="text-xs text-gray-500 font-mono">Document Format</div>
                                    </div>
                                </button>
                            </div>
                        </div>

                        {/* Section: Saved Files */}
                        <div className="p-6 space-y-4 bg-black/20">
                            <label className="text-xs font-mono uppercase text-gray-500 tracking-wider font-bold flex items-center gap-2">
                                <FolderOpen className="w-3 h-3" /> Local Archives
                            </label>

                            <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                                {savedExercises.length === 0 ? (
                                    <div className="text-center py-8 text-gray-600 font-mono text-xs italic">
                                        No archived missions found.
                                    </div>
                                ) : (
                                    savedExercises.map((save) => (
                                        <div key={save.key} className="flex items-center justify-between p-3 bg-white/5 border border-white/5 rounded-lg hover:border-cyber-green/30 transition-colors group">
                                            <div className="flex flex-col cursor-pointer flex-1" onClick={() => handleLoad(save)}>
                                                <span className="text-sm text-white font-medium group-hover:text-cyber-green transition-colors">
                                                    {save.name}
                                                </span>
                                                <span className="text-[10px] text-gray-500 font-mono">
                                                    {new Date(save.timestamp).toLocaleString()}
                                                </span>
                                            </div>
                                            <button
                                                onClick={() => handleDeleteSave(save.key)}
                                                className="p-2 text-gray-600 hover:text-alert-red hover:bg-alert-red/10 rounded transition-colors"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </GlassCard>
            </div>
        </div>
    );
}
