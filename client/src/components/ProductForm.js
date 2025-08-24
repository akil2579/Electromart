import React, { useState, useEffect } from 'react';
import { productAPI } from '../utils/api';
import { PackagePlus, Tag, DollarSign, Box, Info, Image, List, Plus, Minus, Ruler, Building2, Palette, ToggleLeft, ToggleRight } from 'lucide-react';

// Reusable Product Form component for both Add and Edit
const ProductForm = ({ initialData = {}, onSubmit, loading, error, success, formTitle }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    sku: '',
    categoryId: '',
    brandId: '',
    colorId: '',
    basePrice: '',
    electricianPrice: '',
    stockQuantity: '',
    minQuantity: '', // Added minQuantity
    imageUrl: '',
    isActive: true, // Added isActive
    ...initialData // Merge initialData for editing
  });
  const [productSpecifications, setProductSpecifications] = useState(
    initialData.specifications && initialData.specifications.length > 0
      ? initialData.specifications.map(spec => ({
          measurementUnitId: spec.measurementUnitId,
          value: spec.value
        }))
      : [{ measurementUnitId: '', value: '' }]
  );
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [colors, setColors] = useState([]);
  const [measurementUnits, setMeasurementUnits] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesRes, unitsRes, brandsRes, colorsRes] = await Promise.all([
          productAPI.getCategories(),
          productAPI.getMeasurementUnits(),
          productAPI.getBrands(),
          productAPI.getColors()
        ]);
        setCategories(categoriesRes.data);
        setMeasurementUnits(unitsRes.data);
        setBrands(brandsRes.data);
        setColors(colorsRes.data);
      } catch (err) {
        console.error('Failed to fetch initial data for form:', err);
        // setError handled by parent component
      }
    };
    fetchData();
  }, []);

  // Update form data when initialData changes (e.g., when fetching product for edit)
  useEffect(() => {
    if (initialData && Object.keys(initialData).length > 0) {
      setFormData(prev => ({
        ...prev,
        ...initialData,
        categoryId: initialData.categoryId || '',
        brandId: initialData.brandId || '',
        colorId: initialData.colorId || '',
        basePrice: initialData.basePrice !== undefined ? initialData.basePrice.toString() : '',
        electricianPrice: initialData.electricianPrice !== undefined ? initialData.electricianPrice.toString() : '',
        stockQuantity: initialData.stockQuantity !== undefined ? initialData.stockQuantity.toString() : '',
        minQuantity: initialData.minQuantity !== undefined ? initialData.minQuantity.toString() : '',
        isActive: initialData.isActive !== undefined ? initialData.isActive : true,
      }));
      setProductSpecifications(
        initialData.specifications && initialData.specifications.length > 0
          ? initialData.specifications.map(spec => ({
              measurementUnitId: spec.measurementUnitId,
              value: spec.value
            }))
          : [{ measurementUnitId: '', value: '' }]
      );
    }
  }, [initialData]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSpecificationChange = (index, field, value) => {
    const newSpecs = [...productSpecifications];
    newSpecs[index][field] = value;
    setProductSpecifications(newSpecs);
  };

  const addSpecificationRow = () => {
    setProductSpecifications(prev => [...prev, { measurementUnitId: '', value: '' }]);
  };

  const removeSpecificationRow = (index) => {
    setProductSpecifications(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmitInternal = (e) => {
    e.preventDefault();
    const productData = {
      ...formData,
      basePrice: parseFloat(formData.basePrice),
      electricianPrice: formData.electricianPrice ? parseFloat(formData.electricianPrice) : null,
      stockQuantity: parseInt(formData.stockQuantity),
      minQuantity: formData.minQuantity ? parseInt(formData.minQuantity) : 1,
      categoryId: formData.categoryId ? parseInt(formData.categoryId) : null,
      brandId: formData.brandId ? parseInt(formData.brandId) : null,
      colorId: formData.colorId ? parseInt(formData.colorId) : null,
      specifications: productSpecifications.filter(spec => spec.measurementUnitId && spec.value),
      isActive: formData.isActive,
    };
    onSubmit(productData);
  };

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">{formTitle}</h2>
      
      <div className="card p-6 max-w-2xl mx-auto">
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
            <strong className="font-bold">Error!</strong>
            <span className="block sm:inline"> {error}</span>
          </div>
        )}
        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative mb-4" role="alert">
            <strong className="font-bold">Success!</strong>
            <span className="block sm:inline"> {success}</span>
          </div>
        )}

        <form onSubmit={handleSubmitInternal} className="space-y-6">
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">Product Name</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><PackagePlus className="h-5 w-5 text-gray-400" /></div>
              <input type="text" id="name" name="name" value={formData.name} onChange={handleChange} required className="input pl-10" placeholder="e.g., 12 AWG THHN Wire" />
            </div>
          </div>

          <div>
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Info className="h-5 w-5 text-gray-400" /></div>
              <textarea id="description" name="description" value={formData.description} onChange={handleChange} rows="3" className="input pl-10" placeholder="Detailed product description"></textarea>
            </div>
          </div>

          <div>
            <label htmlFor="sku" className="block text-sm font-medium text-gray-700 mb-1">SKU</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Tag className="h-5 w-5 text-gray-400" /></div>
              <input type="text" id="sku" name="sku" value={formData.sku} onChange={handleChange} required className="input pl-10" placeholder="Unique Stock Keeping Unit" />
            </div>
          </div>

          <div>
            <label htmlFor="categoryId" className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><List className="h-5 w-5 text-gray-400" /></div>
              <select id="categoryId" name="categoryId" value={formData.categoryId} onChange={handleChange} required className="input pl-10">
                <option value="">Select a category</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="brandId" className="block text-sm font-medium text-gray-700 mb-1">Brand (Optional)</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Building2 className="h-5 w-5 text-gray-400" /></div>
              <select id="brandId" name="brandId" value={formData.brandId} onChange={handleChange} className="input pl-10">
                <option value="">Select a brand</option>
                {brands.map(brand => (
                  <option key={brand.id} value={brand.id}>{brand.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="colorId" className="block text-sm font-medium text-gray-700 mb-1">Color (Optional)</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Palette className="h-5 w-5 text-gray-400" /></div>
              <select id="colorId" name="colorId" value={formData.colorId} onChange={handleChange} className="input pl-10">
                <option value="">Select a color</option>
                {colors.map(color => (
                  <option key={color.id} value={color.id}>{color.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="basePrice" className="block text-sm font-medium text-gray-700 mb-1">Base Price ($)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><DollarSign className="h-5 w-5 text-gray-400" /></div>
                <input type="number" id="basePrice" name="basePrice" value={formData.basePrice} onChange={handleChange} required min="0.01" step="0.01" className="input pl-10" placeholder="e.g., 45.99" />
              </div>
            </div>
            <div>
              <label htmlFor="electricianPrice" className="block text-sm font-medium text-gray-700 mb-1">Electrician Price ($) (Optional)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><DollarSign className="h-5 w-5 text-gray-400" /></div>
                <input type="number" id="electricianPrice" name="electricianPrice" value={formData.electricianPrice} onChange={handleChange} min="0.01" step="0.01" className="input pl-10" placeholder="e.g., 38.99" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="stockQuantity" className="block text-sm font-medium text-gray-700 mb-1">Stock Quantity</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Box className="h-5 w-5 text-gray-400" /></div>
                <input type="number" id="stockQuantity" name="stockQuantity" value={formData.stockQuantity} onChange={handleChange} required min="0" className="input pl-10" placeholder="e.g., 100" />
              </div>
            </div>
            <div>
              <label htmlFor="minQuantity" className="block text-sm font-medium text-gray-700 mb-1">Minimum Order Quantity</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Box className="h-5 w-5 text-gray-400" /></div>
                <input type="number" id="minQuantity" name="minQuantity" value={formData.minQuantity} onChange={handleChange} required min="1" className="input pl-10" placeholder="e.g., 1" />
              </div>
            </div>
          </div>

          {/* Structured Specifications Input */}
          <div className="border border-gray-200 rounded-md p-4">
            <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center">
              <Ruler className="h-5 w-5 mr-2 text-gray-500" /> Product Specifications
            </h3>
            {productSpecifications.map((spec, index) => (
              <div key={index} className="flex items-end gap-2 mb-3">
                <div className="flex-1">
                  <label htmlFor={`spec-unit-${index}`} className="block text-sm font-medium text-gray-700 mb-1">Measurement Type</label>
                  <select
                    id={`spec-unit-${index}`}
                    value={spec.measurementUnitId}
                    onChange={(e) => handleSpecificationChange(index, 'measurementUnitId', parseInt(e.target.value) || '')}
                    className="input"
                  >
                    <option value="">Select Type</option>
                    {measurementUnits.map(unit => (
                      <option key={unit.id} value={unit.id}>{unit.name} {unit.displayUnit ? `(${unit.displayUnit})` : ''}</option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <label htmlFor={`spec-value-${index}`} className="block text-sm font-medium text-gray-700 mb-1">Value</label>
                  <input
                    type="text"
                    id={`spec-value-${index}`}
                    value={spec.value}
                    onChange={(e) => handleSpecificationChange(index, 'value', e.target.value)}
                    className="input"
                    placeholder="e.g., 12, 600, Black"
                  />
                </div>
                {productSpecifications.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSpecificationRow(index)}
                    className="p-2 text-red-600 hover:text-red-800 rounded-md hover:bg-red-50 transition-colors"
                    title="Remove specification"
                  >
                    <Minus className="h-5 w-5" />
                  </button>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={addSpecificationRow}
              className="btn btn-secondary btn-sm flex items-center space-x-1 mt-2"
            >
              <Plus className="h-4 w-4" />
              <span>Add Specification</span>
            </button>
          </div>

          <div>
            <label htmlFor="imageUrl" className="block text-sm font-medium text-gray-700 mb-1">Image URL (Optional)</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Image className="h-5 w-5 text-gray-400" /></div>
              <input type="url" id="imageUrl" name="imageUrl" value={formData.imageUrl} onChange={handleChange} className="input pl-10" placeholder="https://example.com/product-image.jpg" />
            </div>
          </div>

          {/* isActive Toggle */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-md border border-gray-200">
            <label htmlFor="isActive" className="block text-sm font-medium text-gray-700">
              Product Active (Visible on Storefront)
            </label>
            <button
              type="button"
              id="isActive"
              name="isActive"
              onClick={() => setFormData(prev => ({ ...prev, isActive: !prev.isActive }))}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                formData.isActive ? 'bg-primary-600' : 'bg-gray-200'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  formData.isActive ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          <button
            type="submit"
            className="btn btn-primary w-full flex items-center justify-center space-x-2"
            disabled={loading}
          >
            {loading ? (
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <PackagePlus className="h-5 w-5" />
            )}
            <span>{loading ? 'Processing...' : formTitle}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProductForm;