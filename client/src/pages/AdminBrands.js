import React, { useState, useEffect } from 'react';
import { adminAPI } from '../utils/api';
import { Tag, Plus, Edit, Trash2, Save, XCircle, Building2 } from 'lucide-react';

const AdminBrands = () => {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newBrandName, setNewBrandName] = useState('');
  const [editingBrandId, setEditingBrandId] = useState(null);
  const [editingBrandName, setEditingBrandName] = useState('');

  const fetchBrands = async () => {
    try {
      setLoading(true);
      setError(null);
      // Admin API for brands is the same as productAPI.getBrands, but we'll use adminAPI for consistency
      const response = await adminAPI.getBrands();
      setBrands(response.data);
    } catch (err) {
      console.error('Failed to fetch brands:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load brands.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBrands();
  }, []);

  const handleAddBrand = async (e) => {
    e.preventDefault();
    if (!newBrandName.trim()) {
      alert('Brand name cannot be empty.');
      return;
    }
    try {
      await adminAPI.createBrand({ name: newBrandName });
      setNewBrandName('');
      fetchBrands();
    } catch (err) {
      console.error('Failed to add brand:', err);
      alert(err.response?.data?.message || 'Failed to add brand.');
    }
  };

  const handleEditClick = (brand) => {
    setEditingBrandId(brand.id);
    setEditingBrandName(brand.name);
  };

  const handleSaveEdit = async (brandId) => {
    if (!editingBrandName.trim()) {
      alert('Brand name cannot be empty.');
      return;
    }
    try {
      await adminAPI.updateBrand(brandId, { name: editingBrandName });
      setEditingBrandId(null);
      setEditingBrandName('');
      fetchBrands();
    } catch (err) {
      console.error('Failed to update brand:', err);
      alert(err.response?.data?.message || 'Failed to update brand.');
    }
  };

  const handleDeleteBrand = async (brandId) => {
    if (window.confirm('Are you sure you want to delete this brand? Products associated with this brand will have their brand set to NULL.')) {
      try {
        await adminAPI.deleteBrand(brandId);
        fetchBrands();
      } catch (err) {
        console.error('Failed to delete brand:', err);
        alert(err.response?.data?.message || 'Failed to delete brand.');
      }
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading brands...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 text-center text-red-600">
        <p className="font-semibold text-lg">Error loading brands:</p>
        <p>{error}</p>
        <p className="text-sm text-gray-500 mt-2">Please ensure the backend server is running and you have admin privileges.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Admin: Brand Management</h2>

      <div className="card p-6 mb-8">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Add New Brand</h3>
        <form onSubmit={handleAddBrand} className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <label htmlFor="newBrandName" className="sr-only">Brand Name</label>
            <input
              type="text"
              id="newBrandName"
              className="input"
              placeholder="e.g., Siemens, Schneider Electric"
              value={newBrandName}
              onChange={(e) => setNewBrandName(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary flex items-center justify-center">
            <Plus className="h-5 w-5 mr-2" /> Add Brand
          </button>
        </form>
      </div>

      {brands.length === 0 && (
        <p className="text-center text-gray-600 py-10">No brands defined yet.</p>
      )}

      {brands.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Brand Name</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {brands.map((brand) => (
                <tr key={brand.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {brand.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {editingBrandId === brand.id ? (
                      <input
                        type="text"
                        value={editingBrandName}
                        onChange={(e) => setEditingBrandName(e.target.value)}
                        className="input w-48"
                      />
                    ) : (
                      brand.name
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {editingBrandId === brand.id ? (
                      <>
                        <button
                          onClick={() => handleSaveEdit(brand.id)}
                          className="btn btn-primary btn-sm mr-2"
                        >
                          <Save className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setEditingBrandId(null)}
                          className="btn btn-secondary btn-sm"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleEditClick(brand)}
                          className="btn btn-electric btn-sm mr-2"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteBrand(brand.id)}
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

export default AdminBrands;