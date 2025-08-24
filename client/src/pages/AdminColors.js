import React, { useState, useEffect } from 'react';
import { adminAPI } from '../utils/api';
import { Palette, Plus, Edit, Trash2, Save, XCircle } from 'lucide-react';

const AdminColors = () => {
  const [colors, setColors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newColorName, setNewColorName] = useState('');
  const [newHexCode, setNewHexCode] = useState('#000000'); // Default to black
  const [editingColorId, setEditingColorId] = useState(null);
  const [editingColorName, setEditingColorName] = useState('');
  const [editingHexCode, setEditingHexCode] = useState('');

  const fetchColors = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await adminAPI.getColors(); // Using adminAPI for consistency, though productAPI.getColors also works
      setColors(response.data);
    } catch (err) {
      console.error('Failed to fetch colors:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load colors.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchColors();
  }, []);

  const handleAddColor = async (e) => {
    e.preventDefault();
    if (!newColorName.trim() || !newHexCode.trim()) {
      alert('Color name and hex code are required.');
      return;
    }
    try {
      await adminAPI.createColor({ name: newColorName, hexCode: newHexCode });
      setNewColorName('');
      setNewHexCode('#000000');
      fetchColors();
    } catch (err) {
      console.error('Failed to add color:', err);
      alert(err.response?.data?.message || 'Failed to add color.');
    }
  };

  const handleEditClick = (color) => {
    setEditingColorId(color.id);
    setEditingColorName(color.name);
    setEditingHexCode(color.hexCode);
  };

  const handleSaveEdit = async (colorId) => {
    if (!editingColorName.trim() || !editingHexCode.trim()) {
      alert('Color name and hex code cannot be empty.');
      return;
    }
    try {
      await adminAPI.updateColor(colorId, { name: editingColorName, hexCode: editingHexCode });
      setEditingColorId(null);
      setEditingColorName('');
      setEditingHexCode('');
      fetchColors();
    } catch (err) {
      console.error('Failed to update color:', err);
      alert(err.response?.data?.message || 'Failed to update color.');
    }
  };

  const handleDeleteColor = async (colorId) => {
    if (window.confirm('Are you sure you want to delete this color? Products associated with this color will have their color set to NULL.')) {
      try {
        await adminAPI.deleteColor(colorId);
        fetchColors();
      } catch (err) {
        console.error('Failed to delete color:', err);
        alert(err.response?.data?.message || 'Failed to delete color.');
      }
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading colors...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 text-center text-red-600">
        <p className="font-semibold text-lg">Error loading colors:</p>
        <p>{error}</p>
        <p className="text-sm text-gray-500 mt-2">Please ensure the backend server is running and you have admin privileges.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Admin: Color Management</h2>

      <div className="card p-6 mb-8">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Add New Color</h3>
        <form onSubmit={handleAddColor} className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="flex-1">
            <label htmlFor="newColorName" className="block text-sm font-medium text-gray-700 mb-1">Color Name</label>
            <input
              type="text"
              id="newColorName"
              className="input"
              placeholder="e.g., Red, Black, White"
              value={newColorName}
              onChange={(e) => setNewColorName(e.target.value)}
              required
            />
          </div>
          <div className="flex-1">
            <label htmlFor="newHexCode" className="block text-sm font-medium text-gray-700 mb-1">Hex Code</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                id="newHexCodePicker"
                className="h-10 w-10 rounded-md border border-gray-300 cursor-pointer"
                value={newHexCode}
                onChange={(e) => setNewHexCode(e.target.value)}
                title="Choose color"
              />
              <input
                type="text"
                id="newHexCode"
                className="input flex-1"
                placeholder="#RRGGBB"
                value={newHexCode}
                onChange={(e) => setNewHexCode(e.target.value)}
                pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                title="Hex code (e.g., #FF0000 or #F00)"
                required
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary flex items-center justify-center">
            <Plus className="h-5 w-5 mr-2" /> Add Color
          </button>
        </form>
      </div>

      {colors.length === 0 && (
        <p className="text-center text-gray-600 py-10">No colors defined yet.</p>
      )}

      {colors.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Color Name</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hex Code</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Preview</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {colors.map((color) => (
                <tr key={color.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {color.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {editingColorId === color.id ? (
                      <input
                        type="text"
                        value={editingColorName}
                        onChange={(e) => setEditingColorName(e.target.value)}
                        className="input w-32"
                      />
                    ) : (
                      color.name
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {editingColorId === color.id ? (
                      <input
                        type="text"
                        value={editingHexCode}
                        onChange={(e) => setEditingHexCode(e.target.value)}
                        pattern="^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
                        title="Hex code (e.g., #FF0000 or #F00)"
                        className="input w-24"
                      />
                    ) : (
                      color.hexCode
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div
                      className="w-8 h-8 rounded-full border border-gray-300"
                      style={{ backgroundColor: color.hexCode }}
                      title={color.name}
                    ></div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {editingColorId === color.id ? (
                      <>
                        <button
                          onClick={() => handleSaveEdit(color.id)}
                          className="btn btn-primary btn-sm mr-2"
                        >
                          <Save className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setEditingColorId(null)}
                          className="btn btn-secondary btn-sm"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleEditClick(color)}
                          className="btn btn-electric btn-sm mr-2"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteColor(color.id)}
                          className="btn btn-secondary btn-sm text-red-600 hover:text-red-800"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminColors;