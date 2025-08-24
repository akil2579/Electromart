import React, { useState, useEffect } from 'react';
import { productAPI, adminAPI } from '../utils/api';
import { DollarSign, Tag, Search, Filter } from 'lucide-react';

const AdminProductDiscount = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [categories, setCategories] = useState([]);
  const [filterCategory, setFilterCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingProductId, setEditingProductId] = useState(null);
  const [newElectricianPrice, setNewElectricianPrice] = useState('');

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {
        category: filterCategory,
        search: searchTerm,
      };
      const response = await productAPI.getProducts(params);
      setProducts(response.data.products);
    } catch (err) {
      console.error('Failed to fetch products:', err);
      setError(err.message || 'Failed to load products. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await productAPI.getCategories();
        setCategories(response.data);
      } catch (err) {
        console.error('Failed to fetch categories:', err);
      }
    };
    fetchCategories();
    fetchProducts();
  }, [filterCategory, searchTerm]);

  const handleEditClick = (product) => {
    setEditingProductId(product.id);
    setNewElectricianPrice(product.electricianPrice || product.basePrice);
  };

  const handleSavePrice = async (productId) => {
    if (newElectricianPrice === '' || isNaN(parseFloat(newElectricianPrice)) || parseFloat(newElectricianPrice) < 0) {
      alert('Please enter a valid non-negative number for the electrician price.');
      return;
    }
    try {
      await adminAPI.updateElectricianPrice(productId, parseFloat(newElectricianPrice));
      alert('Electrician price updated successfully!');
      setEditingProductId(null);
      setNewElectricianPrice('');
      fetchProducts(); // Re-fetch products to show updated price
    } catch (err) {
      console.error('Failed to update electrician price:', err);
      alert(err.response?.data?.message || 'Failed to update price.');
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading products...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 text-center text-red-600">
        <p className="font-semibold text-lg">Error loading products:</p>
        <p>{error}</p>
        <p className="text-sm text-gray-500 mt-2">Please ensure the backend server is running and you have admin privileges.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Admin: Manage Product Discounts</h2>

      <div className="card p-6 mb-8">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Filter Products</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Search className="h-5 w-5 text-gray-400" /></div>
              <input
                type="text"
                id="search"
                className="input pl-10"
                placeholder="Search by name or SKU..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="filterCategory" className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Filter className="h-5 w-5 text-gray-400" /></div>
              <select
                id="filterCategory"
                className="input pl-10"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {products.length === 0 && (
        <p className="text-center text-gray-600 py-10">No products found matching your criteria.</p>
      )}

      {products.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product Name</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">SKU</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Base Price</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Electrician Price</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {products.map((product) => (
                <tr key={product.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {product.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {product.sku}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    ${product.basePrice.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {editingProductId === product.id ? (
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={newElectricianPrice}
                        onChange={(e) => setNewElectricianPrice(e.target.value)}
                        className="input w-28 text-center"
                      />
                    ) : (
                      `$${(product.electricianPrice || product.basePrice).toFixed(2)}`
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {editingProductId === product.id ? (
                      <>
                        <button
                          onClick={() => handleSavePrice(product.id)}
                          className="btn btn-primary btn-sm mr-2"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingProductId(null)}
                          className="btn btn-secondary btn-sm"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => handleEditClick(product)}
                        className="btn btn-electric btn-sm"
                      >
                        Edit Price
                      </button>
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

export default AdminProductDiscount;