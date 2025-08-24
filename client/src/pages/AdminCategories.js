import React, { useState, useEffect } from 'react';
import { adminAPI } from '../utils/api';
import { List, Plus, Edit, Trash2, Save, XCircle, Info } from 'lucide-react';

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDescription, setNewCategoryDescription] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');
  const [editingCategoryDescription, setEditingCategoryDescription] = useState('');

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await adminAPI.getCategories(); // Using adminAPI for consistency
      setCategories(response.data);
    } catch (err) {
      console.error('Failed to fetch categories:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load categories.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      alert('Category name is required.');
      return;
    }
    try {
      await adminAPI.createCategory({ name: newCategoryName, description: newCategoryDescription });
      setNewCategoryName('');
      setNewCategoryDescription('');
      fetchCategories();
    } catch (err) {
      console.error('Failed to add category:', err);
      alert(err.response?.data?.message || 'Failed to add category.');
    }
  };

  const handleEditClick = (category) => {
    setEditingCategoryId(category.id);
    setEditingCategoryName(category.name);
    setEditingCategoryDescription(category.description || '');
  };

  const handleSaveEdit = async (categoryId) => {
    if (!editingCategoryName.trim()) {
      alert('Category name cannot be empty.');
      return;
    }
    try {
      await adminAPI.updateCategory(categoryId, { name: editingCategoryName, description: editingCategoryDescription });
      setEditingCategoryId(null);
      setEditingCategoryName('');
      setEditingCategoryDescription('');
      fetchCategories();
    } catch (err) {
      console.error('Failed to update category:', err);
      alert(err.response?.data?.message || 'Failed to update category.');
    }
  };

  const handleDeleteCategory = async (categoryId) => {
    if (window.confirm('Are you sure you want to delete this category? Products associated with this category will have their category set to NULL.')) {
      try {
        await adminAPI.deleteCategory(categoryId);
        fetchCategories();
      } catch (err) {
        console.error('Failed to delete category:', err);
        alert(err.response?.data?.message || 'Failed to delete category.');
      }
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading categories...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 text-center text-red-600">
        <p className="font-semibold text-lg">Error loading categories:</p>
        <p>{error}</p>
        <p className="text-sm text-gray-500 mt-2">Please ensure the backend server is running and you have admin privileges.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Admin: Category Management</h2>

      <div className="card p-6 mb-8">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Add New Category</h3>
        <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-4 items-end">
          <div className="flex-1">
            <label htmlFor="newCategoryName" className="block text-sm font-medium text-gray-700 mb-1">Category Name</label>
            <input
              type="text"
              id="newCategoryName"
              className="input"
              placeholder="e.g., Wiring & Cable"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              required
            />
          </div>
          <div className="flex-1">
            <label htmlFor="newCategoryDescription" className="block text-sm font-medium text-gray-700 mb-1">Description (Optional)</label>
            <input
              type="text"
              id="newCategoryDescription"
              className="input"
              placeholder="e.g., Electrical wiring and cable products"
              value={newCategoryDescription}
              onChange={(e) => setNewCategoryDescription(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary flex items-center justify-center">
            <Plus className="h-5 w-5 mr-2" /> Add Category
          </button>
        </form>
      </div>

      {categories.length === 0 && (
        <p className="text-center text-gray-600 py-10">No categories defined yet.</p>
      )}

      {categories.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Category Name</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {categories.map((category) => (
                <tr key={category.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {category.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {editingCategoryId === category.id ? (
                      <input
                        type="text"
                        value={editingCategoryName}
                        onChange={(e) => setEditingCategoryName(e.target.value)}
                        className="input w-48"
                      />
                    ) : (
                      category.name
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {editingCategoryId === category.id ? (
                      <input
                        type="text"
                        value={editingCategoryDescription}
                        onChange={(e) => setEditingCategoryDescription(e.target.value)}
                        className="input w-64"
                      />
                    ) : (
                      category.description || '-'
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {editingCategoryId === category.id ? (
                      <>
                        <button
                          onClick={() => handleSaveEdit(category.id)}
                          className="btn btn-primary btn-sm mr-2"
                        >
                          <Save className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setEditingCategoryId(null)}
                          className="btn btn-secondary btn-sm"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => handleEditClick(category)}
                          className="btn btn-electric btn-sm mr-2"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(category.id)}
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

export default AdminCategories;