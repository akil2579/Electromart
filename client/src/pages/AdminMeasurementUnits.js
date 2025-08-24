import React, { useState, useEffect } from 'react';
import { adminAPI } from '../utils/api';
import { Ruler, Plus, Edit, Trash2, Save, XCircle } from 'lucide-react';

const AdminMeasurementUnits = () => {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newUnitName, setNewUnitName] = useState('');
  const [newDisplayUnit, setNewDisplayUnit] = useState('');
  const [editingUnitId, setEditingUnitId] = useState(null);
  const [editingUnitName, setEditingUnitName] = useState('');
  const [editingDisplayUnit, setEditingDisplayUnit] = useState('');

  const fetchUnits = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await adminAPI.getMeasurementUnits();
      setUnits(response.data);
    } catch (err) {
      console.error('Failed to fetch measurement units:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load measurement units.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnits();
  }, []);

  const handleAddUnit = async (e) => {
    e.preventDefault();
    if (!newUnitName.trim() || !newDisplayUnit.trim()) {
      alert('Measurement name and display unit cannot be empty.');
      return;
    }
    try {
      await adminAPI.createMeasurementUnit({ name: newUnitName, displayUnit: newDisplayUnit });
      setNewUnitName('');
      setNewDisplayUnit('');
      fetchUnits();
    } catch (err) {
      console.error('Failed to add unit:', err);
      alert(err.response?.data?.message || 'Failed to add measurement unit.');
    }
  };

  const handleEditClick = (unit) => {
    setEditingUnitId(unit.id);
    setEditingUnitName(unit.name);
    setEditingDisplayUnit(unit.displayUnit);
  };

  const handleSaveEdit = async (unitId) => {
    if (!editingUnitName.trim() || !editingDisplayUnit.trim()) {
      alert('Measurement name and display unit cannot be empty.');
      return;
    }
    try {
      await adminAPI.updateMeasurementUnit(unitId, { name: editingUnitName, displayUnit: editingDisplayUnit });
      setEditingUnitId(null);
      setEditingUnitName('');
      setEditingDisplayUnit('');
      fetchUnits();
    } catch (err) {
      console.error('Failed to update unit:', err);
      alert(err.response?.data?.message || 'Failed to update measurement unit.');
    }
  };

  const handleDeleteUnit = async (unitId) => {
    if (window.confirm('Are you sure you want to delete this measurement unit? This cannot be undone and may affect existing products.')) {
      try {
        await adminAPI.deleteMeasurementUnit(unitId);
        fetchUnits();
      } catch (err) {
        console.error('Failed to delete unit:', err);
        alert(err.response?.data?.message || 'Failed to delete measurement unit.');
      }
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading measurement units...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 text-center text-red-600">
        <p className="font-semibold text-lg">Error loading measurement units:</p>
        <p>{error}</p>
        <p className="text-sm text-gray-500 mt-2">Please ensure the backend server is running and you have admin privileges.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Admin: Measurement Units</h2>

      <div className="card p-6 mb-8">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Add New Unit</h3>
        <form onSubmit={handleAddUnit} className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label htmlFor="newUnitName" className="sr-only">Unit Name</label>
            <input
              type="text"
              id="newUnitName"
              className="input"
              placeholder="e.g., Voltage, Gauge"
              value={newUnitName}
              onChange={(e) => setNewUnitName(e.target.value)}
              required
            />
          </div>
          <div className="flex-1">
            <label htmlFor="newDisplayUnit" className="sr-only">Display Unit</label>
            <input
              type="text"
              id="newDisplayUnit"
              className="input"
              placeholder="e.g., V, AWG, Ω, ft (leave empty if none)"
              value={newDisplayUnit}
              onChange={(e) => setNewDisplayUnit(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary flex items-center justify-center">
            <Plus className="h-5 w-5 mr-2" /> Add Unit
          </button>
        </form>
      </div>

      {units.length === 0 && (
        <p className="text-center text-gray-600 py-10">No measurement units defined yet.</p>
      )}

      {units.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Display Unit</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {units.map((unit) => (
                <tr key={unit.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {unit.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {editingUnitId === unit.id ? (
                      <input
                        type="text"
                        value={editingUnitName}
                        onChange={(e) => setEditingUnitName(e.target.value)}
                        className="input w-32"
                      />
                    ) : (
                      unit.name
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {editingUnitId === unit.id ? (
                      <input
                        type="text"
                        value={editingDisplayUnit}
                        onChange={(e) => setEditingDisplayUnit(e.target.value)}
                        className="input w-24"
                      />
                    ) : (
                      unit.displayUnit || '-' // Display '-' if unit is empty
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {editingUnitId === unit.id ? (
                      <>
                        <button
                          onClick={() => handleSaveEdit(unit.id)}
                          className="btn btn-primary btn-sm mr-2"
                        >
                          <Save className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setEditingUnitId(null)}
                          className="btn btn-secondary btn-sm"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleEditClick(unit)}
                          className="btn btn-electric btn-sm mr-2"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteUnit(unit.id)}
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

export default AdminMeasurementUnits;