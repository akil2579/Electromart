import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../utils/api';
import {
  Save, Trash2, Plus, Edit, Pencil, Layers,
  Lightbulb, Plug, ToggleRight, // Existing icons
  X, Square, PanelLeft, ArrowRight, Fan, BellRing, Target, DoorOpen, // New icons for symbols
  Circle, Minus, // General shapes for drawing complex symbols
} from 'lucide-react';

const DrawElectricalPlan = () => {
  const { user } = useAuth();
  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentLinePath, setCurrentLinePath] = useState([]); // Stores points for the current line being drawn
  const [drawingElements, setDrawingElements] = useState([]); // Stores all elements: {type: 'line', path: []} or {type: 'symbol', symbolType: 'outlet', x: 10, y: 20}
  const [selectedTool, setSelectedTool] = useState('draw'); // 'draw', 'outlet', 'light', 'switch', 'ceiling_luminaire_x', etc.
  const [savedDrawings, setSavedDrawings] = useState([]);
  const [loadingDrawings, setLoadingDrawings] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [saveError, setSaveError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(null);
  const [drawingName, setDrawingName] = useState('');
  const [selectedDrawingId, setSelectedDrawingId] = useState(null);

  const fetchDrawings = useCallback(async () => {
    if (!user) return;
    setLoadingDrawings(true);
    setFetchError(null);
    try {
      const response = await authAPI.getUserElectricalDrawings();
      setSavedDrawings(response.data);
    } catch (err) {
      console.error('Failed to fetch electrical drawings:', err);
      setFetchError(err.response?.data?.message || err.message || 'Failed to load your drawings.');
    } finally {
      setLoadingDrawings(false);
    }
  }, [user]);

  useEffect(() => {
    fetchDrawings();
  }, [fetchDrawings]);

  const getCanvasContext = () => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    return ctx;
  };

  // Helper function to draw a line
  const drawLine = (ctx, path, color = '#3b82f6', lineWidth = 2) => {
    if (path.length === 0) return;
    ctx.beginPath();
    ctx.moveTo(path[0].x, path[0].y);
    for (let i = 1; i < path.length; i++) {
      ctx.lineTo(path[i].x, path[i].y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  // Helper function to draw a symbol
  const drawSymbol = (ctx, symbol) => {
    const { x, y, symbolType, size = 20, color = '#000000' } = symbol;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.font = `${size * 0.8}px Arial`; // For text symbols

    switch (symbolType) {
      case 'outlet':
        // Simple rectangle with two lines
        ctx.strokeRect(x - size / 2, y - size / 2, size, size);
        ctx.beginPath();
        ctx.moveTo(x - size / 4, y - size / 4);
        ctx.lineTo(x - size / 8, y - size / 8);
        ctx.moveTo(x + size / 4, y + size / 4);
        ctx.lineTo(x + size / 8, y + size / 8);
        ctx.stroke();
        break;
      case 'light':
        // Circle with a cross
        ctx.beginPath();
        ctx.arc(x, y, size / 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - size / 2, y);
        ctx.lineTo(x + size / 2, y);
        ctx.moveTo(x, y - size / 2);
        ctx.lineTo(x, y + size / 2);
        ctx.stroke();
        break;
      case 'switch':
        // Small circle with a line
        ctx.beginPath();
        ctx.arc(x, y, size / 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + size / 2, y - size / 2);
        ctx.stroke();
        break;
      case 'ceiling_luminaire_x': // Ceiling mounted luminaire (X)
        ctx.beginPath();
        ctx.moveTo(x - size / 2, y - size / 2);
        ctx.lineTo(x + size / 2, y + size / 2);
        ctx.moveTo(x + size / 2, y - size / 2);
        ctx.lineTo(x - size / 2, y + size / 2);
        ctx.stroke();
        break;
      case 'enclosed_luminaire_x': // Enclosed ceiling luminaire ([X])
        ctx.strokeRect(x - size / 2, y - size / 2, size, size);
        ctx.beginPath();
        ctx.moveTo(x - size / 2, y - size / 2);
        ctx.lineTo(x + size / 2, y + size / 2);
        ctx.moveTo(x + size / 2, y - size / 2);
        ctx.lineTo(x - size / 2, y + size / 2);
        ctx.stroke();
        break;
      case 'wall_light_x': // Wall light (X with line)
        ctx.beginPath();
        ctx.moveTo(x - size / 2, y - size / 2);
        ctx.lineTo(x + size / 2, y + size / 2);
        ctx.moveTo(x + size / 2, y - size / 2);
        ctx.lineTo(x - size / 2, y + size / 2);
        ctx.moveTo(x - size / 2, y); // Horizontal line from left
        ctx.lineTo(x - size, y);
        ctx.stroke();
        break;
      case 'down_lighter': // Down lighter ((X) ->)
        ctx.beginPath();
        ctx.arc(x, y, size / 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - size / 4, y - size / 4);
        ctx.lineTo(x + size / 4, y + size / 4);
        ctx.moveTo(x + size / 4, y - size / 4);
        ctx.lineTo(x - size / 4, y + size / 4);
        ctx.stroke();
        // Arrow pointing right
        ctx.beginPath();
        ctx.moveTo(x + size / 2, y);
        ctx.lineTo(x + size / 2 + 10, y);
        ctx.lineTo(x + size / 2 + 5, y - 5);
        ctx.moveTo(x + size / 2 + 10, y);
        ctx.lineTo(x + size / 2 + 5, y + 5);
        ctx.stroke();
        break;
      case 'ceiling_fan': // Ceiling Fan (F in circle)
        ctx.beginPath();
        ctx.arc(x, y, size / 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillText('F', x - size * 0.2, y + size * 0.25);
        break;
      case 'emergency_light_x_dot': // Emergency light (X with black dot below)
        ctx.beginPath();
        ctx.moveTo(x - size / 2, y - size / 2);
        ctx.lineTo(x + size / 2, y + size / 2);
        ctx.moveTo(x + size / 2, y - size / 2);
        ctx.lineTo(x - size / 2, y + size / 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y + size * 0.7, size * 0.15, 0, Math.PI * 2); // Black dot
        ctx.fill();
        break;
      case 'spotlight_single': // Spotlight, Single Head (circle with two cones)
        ctx.beginPath();
        ctx.arc(x, y, size / 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x + size / 2, y - size / 4);
        ctx.lineTo(x + size / 2 + 10, y - size / 2);
        ctx.lineTo(x + size / 2 + 10, y);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x + size / 2, y + size / 4);
        ctx.lineTo(x + size / 2 + 10, y);
        ctx.lineTo(x + size / 2 + 10, y + size / 2);
        ctx.closePath();
        ctx.fill();
        break;
      case 'exit_sign_wall': // Exit Sign, Wall Mounted (X in circle with line)
        ctx.beginPath();
        ctx.arc(x, y, size / 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - size / 4, y - size / 4);
        ctx.lineTo(x + size / 4, y + size / 4);
        ctx.moveTo(x + size / 4, y - size / 4);
        ctx.lineTo(x - size / 4, y + size / 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - size / 2, y); // Horizontal line from left
        ctx.lineTo(x - size, y);
        ctx.stroke();
        break;
      default:
        // Fallback for unknown symbols
        ctx.strokeRect(x - size / 2, y - size / 2, size, size);
        ctx.fillText('?', x - size * 0.2, y + size * 0.25);
        break;
    }
  };

  const redrawCanvas = useCallback((elementsToDraw = []) => {
    const ctx = getCanvasContext();
    if (!ctx) return;

    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    elementsToDraw.forEach(element => {
      if (element.type === 'line') {
        drawLine(ctx, element.path);
      } else if (element.type === 'symbol') {
        drawSymbol(ctx, element);
      }
    });
  }, []);

  useEffect(() => {
    redrawCanvas(drawingElements); // Redraw all elements when drawingElements changes
    if (isDrawing && currentLinePath.length > 0) {
      // Also draw the current line being drawn for live feedback
      const ctx = getCanvasContext();
      if (ctx) {
        drawLine(ctx, currentLinePath);
      }
    }
  }, [drawingElements, currentLinePath, isDrawing, redrawCanvas]);


  const handleMouseDown = ({ nativeEvent }) => {
    if (!user) {
      setSaveError('Please log in to draw.');
      return;
    }
    const { offsetX, offsetY } = nativeEvent;

    if (selectedTool === 'draw') {
      setIsDrawing(true);
      setCurrentLinePath([{ x: offsetX, y: offsetY }]);
    } else {
      // Place symbol
      const newSymbol = {
        type: 'symbol',
        symbolType: selectedTool,
        x: offsetX,
        y: offsetY,
        size: 20, // Default size for symbols
        color: '#000000' // Default color
      };
      setDrawingElements(prev => [...prev, newSymbol]);
      setSelectedTool('draw'); // Reset to draw tool after placing one symbol
      setSaveSuccess(null); // Clear success message on new action
      setSaveError(null); // Clear error message on new action
    }
  };

  const handleMouseMove = ({ nativeEvent }) => {
    if (!isDrawing || selectedTool !== 'draw') return;
    const { offsetX, offsetY } = nativeEvent;
    setCurrentLinePath(prev => [...prev, { x: offsetX, y: offsetY }]);
  };

  const handleMouseUp = () => {
    if (isDrawing && selectedTool === 'draw') {
      setIsDrawing(false);
      if (currentLinePath.length > 1) { // Only save if it's a meaningful line
        setDrawingElements(prev => [...prev, { type: 'line', path: currentLinePath }]);
      }
      setCurrentLinePath([]);
    }
  };

  const handleMouseOut = () => {
    // If drawing and mouse leaves canvas, stop drawing and save current line
    if (isDrawing && selectedTool === 'draw') {
      setIsDrawing(false);
      if (currentLinePath.length > 1) {
        setDrawingElements(prev => [...prev, { type: 'line', path: currentLinePath }]);
      }
      setCurrentLinePath([]);
    }
  };

  const clearCanvas = () => {
    setDrawingElements([]);
    setCurrentLinePath([]);
    setSelectedDrawingId(null);
    setDrawingName('');
    setSaveError(null);
    setSaveSuccess(null);
    setSelectedTool('draw'); // Reset tool to draw
  };

  const handleSaveDrawing = async (e) => {
    e.preventDefault();
    if (!user) {
      setSaveError('Please log in to save your drawing.');
      return;
    }
    if (!drawingName.trim()) {
      setSaveError('Please enter a name for your drawing.');
      return;
    }

    setSaveError(null);
    setSaveSuccess(null);

    if (drawingElements.length === 0 && currentLinePath.length === 0) {
      setSaveError('Canvas is empty. Draw something before saving!');
      return;
    }

    // Combine current line (if any) with existing elements for saving
    const elementsToSave = currentLinePath.length > 1
      ? [...drawingElements, { type: 'line', path: currentLinePath }]
      : [...drawingElements];

    try {
      setSaveSuccess('Saving...');
      const response = await authAPI.saveElectricalDrawing(drawingName, JSON.stringify(elementsToSave));
      setSaveSuccess(response.data.message);
      setDrawingName('');
      setSelectedDrawingId(null);
      fetchDrawings(); // Refresh list
      clearCanvas(); // Clear canvas after saving
    } catch (err) {
      console.error('Failed to save drawing:', err);
      setSaveError(err.response?.data?.message || err.message || 'Failed to save drawing.');
    }
  };

  const handleLoadDrawing = (drawing) => {
    try {
      const loadedElements = JSON.parse(drawing.documentData);
      setDrawingElements(loadedElements);
      setSelectedDrawingId(drawing.id);
      setDrawingName(drawing.fileName);
      setSaveError(null);
      setSaveSuccess(null);
      setSelectedTool('draw'); // Reset tool to draw after loading
    } catch (e) {
      console.error('Error parsing drawing data:', e);
      setSaveError('Failed to load drawing data. It might be corrupted.');
    }
  };

  const handleDeleteDrawing = async (drawingId, fileName) => {
    if (window.confirm(`Are you sure you want to delete "${fileName}"? This cannot be undone.`)) {
      try {
        await authAPI.deleteElectricalDrawing(drawingId);
        alert('Drawing deleted successfully!');
        fetchDrawings();
        if (selectedDrawingId === drawingId) {
          clearCanvas(); // Clear canvas if the deleted drawing was currently loaded
        }
      } catch (err) {
        console.error('Failed to delete drawing:', err);
        alert(err.response?.data?.message || 'Failed to delete drawing.');
      }
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto p-8 text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Access Denied</h2>
        <p className="text-gray-600 mb-6">Please log in to use the drawing tool.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Draw Electrical Plan</h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="card p-6 mb-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
              <Pencil className="h-6 w-6 mr-2 text-primary-600" /> Drawing Canvas
            </h3>
            <p className="text-gray-600 mb-4">
              Use the tools below to draw lines or place electrical symbols. Click a symbol to select it, then click on the canvas to place.
            </p>

            {/* Toolbox */}
            <div className="mb-4 flex flex-wrap gap-3 p-3 border border-gray-200 rounded-md bg-gray-50">
              <button
                type="button"
                onClick={() => setSelectedTool('draw')}
                className={`btn ${selectedTool === 'draw' ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
              >
                <Pencil className="h-5 w-5" /> <span>Draw Line</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTool('outlet')}
                className={`btn ${selectedTool === 'outlet' ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
              >
                <Plug className="h-5 w-5" /> <span>Outlet</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTool('light')}
                className={`btn ${selectedTool === 'light' ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
              >
                <Lightbulb className="h-5 w-5" /> <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTool('switch')}
                className={`btn ${selectedTool === 'switch' ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
              >
                <ToggleRight className="h-5 w-5" /> <span>Switch</span>
              </button>
              {/* NEW SYMBOLS */}
              <button
                type="button"
                onClick={() => setSelectedTool('ceiling_luminaire_x')}
                className={`btn ${selectedTool === 'ceiling_luminaire_x' ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
                title="Ceiling Luminaire (X)"
              >
                <X className="h-5 w-5" /> <span>Ceiling Light</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTool('enclosed_luminaire_x')}
                className={`btn ${selectedTool === 'enclosed_luminaire_x' ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
                title="Enclosed Ceiling Luminaire ([X])"
              >
                <Square className="h-5 w-5" /> <X className="h-3 w-3 absolute" /> <span>Enclosed Light</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTool('wall_light_x')}
                className={`btn ${selectedTool === 'wall_light_x' ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
                title="Wall Light (X with line)"
              >
                <PanelLeft className="h-5 w-5" /> <span>Wall Light</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTool('down_lighter')}
                className={`btn ${selectedTool === 'down_lighter' ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
                title="Down Lighter ((X) ->)"
              >
                <Circle className="h-5 w-5" /> <ArrowRight className="h-3 w-3 absolute right-1" /> <span>Downlight</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTool('ceiling_fan')}
                className={`btn ${selectedTool === 'ceiling_fan' ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
                title="Ceiling Fan (F in circle)"
              >
                <Fan className="h-5 w-5" /> <span>Ceiling Fan</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTool('emergency_light_x_dot')}
                className={`btn ${selectedTool === 'emergency_light_x_dot' ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
                title="Emergency Light (X with dot)"
              >
                <BellRing className="h-5 w-5" /> <span>Emergency Light</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTool('spotlight_single')}
                className={`btn ${selectedTool === 'spotlight_single' ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
                title="Spotlight, Single Head"
              >
                <Target className="h-5 w-5" /> <span>Spotlight</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTool('exit_sign_wall')}
                className={`btn ${selectedTool === 'exit_sign_wall' ? 'btn-primary' : 'btn-secondary'} flex items-center space-x-2`}
                title="Exit Sign, Wall Mounted"
              >
                <DoorOpen className="h-5 w-5" /> <span>Exit Sign</span>
              </button>
              {/* END NEW SYMBOLS */}
              <button onClick={clearCanvas} className="btn btn-secondary flex items-center space-x-2">
                <Trash2 className="h-5 w-5" /> <span>Clear All</span>
              </button>
            </div>

            <canvas
              ref={canvasRef}
              width={800}
              height={500}
              className="border border-gray-300 rounded-md bg-white cursor-crosshair shadow-inner"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseOut={handleMouseOut}
            ></canvas>
          </div>

          <div className="card p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
              <Save className="h-6 w-6 mr-2 text-primary-600" /> Save Drawing
            </h3>
            <form onSubmit={handleSaveDrawing} className="space-y-4">
              <div>
                <label htmlFor="drawingName" className="block text-sm font-medium text-gray-700 mb-1">Drawing Name</label>
                <input
                  type="text"
                  id="drawingName"
                  className="input"
                  placeholder="e.g., Living Room Wiring, Kitchen Layout"
                  value={drawingName}
                  onChange={(e) => setDrawingName(e.target.value)}
                  required
                />
              </div>
              {saveError && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
                  <strong className="font-bold">Error!</strong>
                  <span className="block sm:inline"> {saveError}</span>
                </div>
              )}
              {saveSuccess && (
                <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative" role="alert">
                  <strong className="font-bold">Success!</strong>
                  <span className="block sm:inline"> {saveSuccess}</span>
                </div>
              )}
              <button
                type="submit"
                className="btn btn-primary w-full flex items-center justify-center space-x-2"
                disabled={loadingDrawings}
              >
                <Save className="h-5 w-5" /> <span>Save Drawing</span>
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-4">
            <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
              <Layers className="h-6 w-6 mr-2 text-primary-600" /> Your Saved Drawings
            </h3>
            {loadingDrawings && (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto"></div>
                <p className="mt-2 text-gray-600">Loading your drawings...</p>
              </div>
            )}
            {fetchError && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
                <strong className="font-bold">Error!</strong>
                <span className="block sm:inline"> {fetchError}</span>
              </div>
            )}
            {!loadingDrawings && !fetchError && savedDrawings.length === 0 && (
              <p className="text-gray-600 text-center py-4">No drawings saved yet.</p>
            )}
            {!loadingDrawings && !fetchError && savedDrawings.length > 0 && (
              <div className="space-y-3">
                {savedDrawings.map(drawing => (
                  <div key={drawing.id} className={`flex items-center justify-between p-3 border rounded-md ${selectedDrawingId === drawing.id ? 'border-primary-500 bg-primary-50' : 'border-gray-200 bg-gray-50'}`}>
                    <div className="flex-grow">
                      <p className="font-medium text-gray-900">{drawing.fileName}</p>
                      <p className="text-sm text-gray-500">Saved: {new Date(drawing.uploadDate).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center space-x-2 ml-2">
                      <button
                        onClick={() => handleLoadDrawing(drawing)}
                        className="text-primary-600 hover:text-primary-900 p-2 rounded-full hover:bg-primary-100 transition-colors"
                        title="Load Drawing"
                      >
                        <Edit className="h-5 w-5" />
                      </button>
                      <button
                        onClick={() => handleDeleteDrawing(drawing.id, drawing.fileName)}
                        className="text-red-600 hover:text-red-800 p-2 rounded-full hover:bg-red-50 transition-colors"
                        title="Delete Document"
                      >
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DrawElectricalPlan;