import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import TopAssetBar from './components/TopAssetBar';
import Toolbar from './components/Toolbar';
import SideTools from './components/SideTools';
import FieldCanvasAdvanced, { FIELD_DIMENSIONS } from './components/FieldCanvasAdvanced';
import { SettingsModal } from './components/SettingsModal';
import SessionDetailsForm from './components/SessionDetailsForm';
import './App.css'; // Assuming this has basic layout styles or is empty
import './index.css'; // Tailwind still there, but structure drives layout

function App() {
  // --- State ---
  const [activeToolId, setActiveToolId] = useState('select');
  const [elements, setElements] = useState([]);
  const [selectedElementId, setSelectedElementId] = useState(null);
  const [selectedColor, setSelectedColor] = useState('#000000'); // Default color

  // Undo/Redo State
  const [past, setPast] = useState([]);
  const [future, setFuture] = useState([]);

  // Modal State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [exerciseName, setExerciseName] = useState('New Exercise');

  // Field State
  const [fieldType, setFieldType] = useState('full');
  const [fieldPerspective, setFieldPerspective] = useState('straight');
  const [goalkeeperPose, setGoalkeeperPose] = useState('normal');


  const [sessionDetails, setSessionDetails] = useState({
    warmup: '',
    preparation: '',
    main: '',
    time: '',
    gkCount: ''
  });

  // --- Logic Helpers ---
  const selectedElement = elements.find(el => el.id === selectedElementId);

  // --- History Management ---
  const saveToHistory = useCallback((currentElements) => {
    setPast(prev => [...prev, currentElements]);
    setFuture([]);
  }, []);

  const undo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    const newPast = past.slice(0, past.length - 1);

    setFuture(prev => [elements, ...prev]);
    setElements(previous);
    setPast(newPast);
    setSelectedElementId(null);
  }, [past, elements]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    const newFuture = future.slice(1);

    setPast(prev => [...prev, elements]);
    setElements(next);
    setFuture(newFuture);
    setSelectedElementId(null);
  }, [future, elements]);

  const handleElementAdd = useCallback((newElement) => {
    saveToHistory(elements);
    setElements(prev => {
      const maxId = prev.length > 0 ? Math.max(...prev.map(e => e.id)) : 0;
      const elementWithId = { ...newElement, id: maxId + 1 };
      return [...prev, elementWithId];
    });
  }, [elements, saveToHistory]);

  const handleElementUpdate = useCallback((id, updates) => {
    setElements(prev => {
      const next = prev.map(el => el.id === id ? { ...el, ...updates } : el);
      return next;
    });
  }, []);

  const handleElementDelete = useCallback((id) => {
    saveToHistory(elements);
    setElements(prev => prev.filter(el => el.id !== id));
    setSelectedElementId(null);
  }, [elements, saveToHistory]);

  const handleDeleteSelected = () => {
    if (selectedElementId) handleElementDelete(selectedElementId);
  };

  const handleDuplicateSelected = () => {
    const selected = elements.find(el => el.id === selectedElementId);
    if (!selected) return;
    const maxId = elements.length > 0 ? Math.max(...elements.map(e => e.id)) : 0;
    const newElement = {
      ...selected,
      id: maxId + 1,
      x: selected.x + 10,
      y: selected.y + 10
    };
    saveToHistory(elements);
    setElements(prev => [...prev, newElement]);
    setSelectedElementId(newElement.id);
  };

  // Header Action Handlers
  const handleShare = (options = {}) => {
    // Export options: { full: boolean, type: 'png' | 'pdf' }
    if (options.type === 'pdf') {
      // PDF Export (Always Full usually, but logic supports it)
      window.dispatchEvent(new CustomEvent('exportPDF', {
        detail: {
          sessionDetails: options.full ? sessionDetails : null,
          exerciseName: exerciseName
        }
      }));
    } else {
      // PNG Export (Field Only OR Full Image)
      window.dispatchEvent(new CustomEvent('exportPNG', {
        detail: {
          sessionDetails: options.full ? sessionDetails : null, // Pass details if full is requested
          exerciseName: exerciseName
        }
      }));
    }
  };

  const handleNew = () => {
    if (confirm('Create new training plan? Current work will be lost unless saved.')) {
      saveToHistory(elements);
      setElements([]);
      setSessionDetails({ warmup: '', preparation: '', main: '', time: '', gkCount: '' });
      setExerciseName('New Exercise');
      setSelectedElementId(null);
    }
  };

  const handleLoad = () => {
    // Open settings modal to load
    setIsSettingsOpen(true);
  };

  const handleSave = () => {
    const exercise = {
      id: Date.now(),
      name: exerciseName,
      fieldType,
      fieldPerspective,
      goalkeeperPose,
      elements,
      sessionDetails, // Save details
      createdAt: new Date().toISOString()
    };

    const saved = JSON.parse(localStorage.getItem('goalkeeperExercises') || '[]');
    saved.push(exercise);
    localStorage.setItem('goalkeeperExercises', JSON.stringify(saved));

    alert(`Exercise "${exerciseName}" saved successfully!`);
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'Z'))) { e.preventDefault(); redo(); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'd') { e.preventDefault(); handleDuplicateSelected(); }
      if (e.key === 'Delete' || (e.key === 'Backspace' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA')) {
        if (selectedElementId) handleDeleteSelected();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, selectedElementId, handleDuplicateSelected]);


  // Layout Logic ("Old Shape")
  // Flex layout: Header -> TopAssetBar -> Row(Toolbar, Canvas+Form, SideTools)

  return (
    <div className="flex flex-col h-screen bg-gray-100 font-sans overflow-hidden">

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        elements={elements}
        onLoadElements={(els, details) => {
          saveToHistory(elements);
          setElements(els);
          if (details) setSessionDetails(details);
        }}
        exerciseName={exerciseName}
        onExerciseNameChange={setExerciseName}
      />

      {/* Top Section */}
      <div className="flex-none bg-white shadow-sm z-20">
        <Header
          exerciseName={exerciseName}
          onShare={handleShare}
          onNew={handleNew}
          onLoad={handleLoad}
          onSave={handleSave}
        />
        <TopAssetBar
          onAssetSelect={(asset) => {
            // Switch to 'select' and prep the next click adds asset, or drag?
            // The old logic presumably handled this or we used activeToolId.
            // Let's assume TopAssetBar might set a specific tool or just insert?
            // Checking TopAssetBar usage, it typically sets category or selects an item. 
            // If it returns an asset object, we might want to set activeToolId to 'select' and maybe store 'pendingAsset'.
            // BUT, FieldCanvas checks `activeTool`. If `activeTool` is an object, it stamps it.
            setActiveToolId(asset); // asset object passed as tool
          }}
          // Pass layout props for asset context
          fieldType={fieldType}
          onFieldTypeChange={setFieldType}
          fieldPerspective={fieldPerspective}
          onFieldPerspectiveChange={setFieldPerspective}
        />
      </div>

      {/* Main Workspace */}
      <div className="flex flex-1 overflow-hidden">

        {/* Left Toolbar */}
        <div className="flex-none w-16 bg-white border-r border-gray-200 z-10">
          <Toolbar
            selectedTool={activeToolId}
            onToolSelect={setActiveToolId}
            selectedColor={selectedColor}
            onColorSelect={setSelectedColor}
            onUndo={undo}
            onRedo={redo}
            canUndo={past.length > 0}
            canRedo={future.length > 0}
          />
        </div>

        {/* Center Canvas + Form Container */}
        <div className="flex-1 flex flex-col relative bg-gray-200 overflow-y-auto scroll-smooth">
          {/* Canvas Area */}
          <div className="flex-none w-full min-h-[calc(100vh-64px)] flex items-center justify-center p-4">
            <FieldCanvasAdvanced
              fieldType={fieldType}
              fieldPerspective={fieldPerspective}
              activeTool={activeToolId}
              selectedColor={selectedColor}
              elements={elements}
              onElementAdd={handleElementAdd}
              onElementUpdate={handleElementUpdate}
              onElementDelete={handleElementDelete}
              goalkeeperPose={goalkeeperPose}
              selectedElementId={selectedElementId}
              onSelectElement={setSelectedElementId}
            />
          </div>

          {/* Form Area */}
          <div className="flex-none bg-white border-t border-gray-300 z-10 p-4">
            <SessionDetailsForm
              details={sessionDetails}
              onChange={setSessionDetails}
            />
          </div>
        </div>

        {/* Right Properties */}
        <div className="flex-none w-80 bg-white border-l border-gray-200 z-10">
          <SideTools
            fieldType={fieldType}
            onFieldTypeChange={setFieldType}
            fieldPerspective={fieldPerspective}
            onFieldPerspectiveChange={setFieldPerspective}
            goalkeeperPose={goalkeeperPose}
            onGoalkeeperPoseChange={setGoalkeeperPose}
            elements={elements}
            onElementsChange={setElements}
            exerciseName={exerciseName}
            onExerciseNameChange={setExerciseName}
            selectedElementId={selectedElementId}
            onElementUpdate={handleElementUpdate}
            // Color Props
            selectedColor={selectedColor}
            onColorChange={setSelectedColor}
            activeTool={activeToolId}
          />
        </div>

      </div>
    </div>
  );
}

export default App;
