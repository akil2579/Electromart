import React, { useState, useEffect } from 'react';
import { productAPI } from '../utils/api';
import ProductCard from '../components/ProductCard';
import { useSearchParams } from 'react-router-dom';
import { Search, Filter, DollarSign, Palette } from 'lucide-react'; // Import new icons

const Products = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [colors, setColors] = useState([]); // NEW: State for colors
  const [searchParams, setSearchParams] = useSearchParams();

  const currentCategory = searchParams.get('category') || '';
  const currentSearch = searchParams.get('search') || '';
  const currentBrand = searchParams.get('brand') || '';
  const currentMinPrice = searchParams.get('minPrice') || ''; // NEW: Get current minPrice
  const currentMaxPrice = searchParams.get('maxPrice') || ''; // NEW: Get current maxPrice
  const currentColor = searchParams.get('color') || ''; // NEW: Get current color

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [categoriesRes, brandsRes, colorsRes] = await Promise.all([ // Fetch colors too
          productAPI.getCategories(),
          productAPI.getBrands(),
          productAPI.getColors() // Fetch colors
        ]);
        setCategories(categoriesRes.data);
        setBrands(brandsRes.data);
        setColors(colorsRes.data); // Set colors state
      } catch (err) {
        console.error('Failed to fetch initial data (categories/brands/colors):', err);
        setError('Failed to load categories, brands, or colors.');
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        setError(null);
        const params = {
          category: currentCategory,
          search: currentSearch,
          brand: currentBrand,
          minPrice: currentMinPrice, // NEW: Include minPrice in params
          maxPrice: currentMaxPrice, // NEW: Include maxPrice in params
          color: currentColor, // NEW: Include color in params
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
    fetchProducts();
  }, [currentCategory, currentSearch, currentBrand, currentMinPrice, currentMaxPrice, currentColor]); // Add new filters to dependency array

  const handleSearchChange = (e) => { // ADDED: Handler for search input
    const newSearch = e.target.value;
    setSearchParams(prev => {
      if (newSearch) {
        prev.set('search', newSearch);
      } else {
        prev.delete('search');
      }
      return prev;
    }, { replace: true });
  };

  const handleCategoryChange = (e) => {
    const newCategory = e.target.value;
    setSearchParams(prev => {
      if (newCategory) {
        prev.set('category', newCategory);
      } else {
        prev.delete('category');
      }
      return prev;
    }, { replace: true });
  };

  const handleBrandChange = (e) => {
    const newBrand = e.target.value;
    setSearchParams(prev => {
      if (newBrand) {
        prev.set('brand', newBrand);
      } else {
        prev.delete('brand');
      }
      return prev;
    }, { replace: true });
  };

  const handleColorChange = (e) => { // Handler for color filter
    const newColor = e.target.value;
    setSearchParams(prev => {
      if (newColor) {
        prev.set('color', newColor);
      } else {
        prev.delete('color');
      }
      return prev;
    }, { replace: true });
  };

  const handleMinPriceChange = (e) => { // Handler for minPrice filter
    const newMinPrice = e.target.value;
    setSearchParams(prev => {
      if (newMinPrice) {
        prev.set('minPrice', newMinPrice);
      } else {
        prev.delete('minPrice');
      }
      return prev;
    }, { replace: true });
  };

  const handleMaxPriceChange = (e) => { // Handler for maxPrice filter
    const newMaxPrice = e.target.value;
    setSearchParams(prev => {
      if (newMaxPrice) {
        prev.set('maxPrice', newMaxPrice);
      } else {
        prev.delete('maxPrice');
      }
      return prev;
    }, { replace: true });
  };

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Our Products</h2>

      <div className="flex flex-col md:flex-row flex-wrap gap-4 mb-8"> {/* Added flex-wrap */}
        <div className="flex-1 relative min-w-[200px]"> {/* Added min-w */}
          <label htmlFor="search" className="sr-only">Search products</label>
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Search className="h-5 w-5 text-gray-400" /></div>
          <input
            type="text"
            id="search"
            className="input pl-10"
            placeholder="Search products by name, description, or SKU..."
            value={currentSearch}
            onChange={handleSearchChange}
          />
        </div>
        <div className="w-full md:w-auto relative">
          <label htmlFor="category" className="sr-only">Filter by category</label>
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Filter className="h-5 w-5 text-gray-400" /></div>
          <select
            id="category"
            className="input pl-10"
            value={currentCategory}
            onChange={handleCategoryChange}
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </div>
        <div className="w-full md:w-auto relative">
          <label htmlFor="brand" className="sr-only">Filter by brand</label>
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Filter className="h-5 w-5 text-gray-400" /></div>
          <select
            id="brand"
            className="input pl-10"
            value={currentBrand}
            onChange={handleBrandChange}
          >
            <option value="">All Brands</option>
            {brands.map(brand => (
              <option key={brand.id} value={brand.id}>{brand.name}</option>
            ))}
          </select>
        </div>
        {/* NEW: Color Filter */}
        <div className="w-full md:w-auto relative">
          <label htmlFor="color" className="sr-only">Filter by color</label>
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Palette className="h-5 w-5 text-gray-400" /></div>
          <select
            id="color"
            className="input pl-10"
            value={currentColor}
            onChange={handleColorChange}
          >
            <option value="">All Colors</option>
            {colors.map(color => (
              <option key={color.id} value={color.id}>{color.name}</option>
            ))}
          </select>
        </div>
        {/* NEW: Price Range Filters */}
        <div className="flex gap-4 w-full md:w-auto">
          <div className="flex-1 relative">
            <label htmlFor="minPrice" className="sr-only">Min Price</label>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><DollarSign className="h-5 w-5 text-gray-400" /></div>
            <input
              type="number"
              id="minPrice"
              className="input pl-10"
              placeholder="Min Price"
              value={currentMinPrice}
              onChange={handleMinPriceChange}
              min="0"
              step="0.01"
            />
          </div>
          <div className="flex-1 relative">
            <label htmlFor="maxPrice" className="sr-only">Max Price</label>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><DollarSign className="h-5 w-5 text-gray-400" /></div>
            <input
              type="number"
              id="maxPrice"
              className="input pl-10"
              placeholder="Max Price"
              value={currentMaxPrice}
              onChange={handleMaxPriceChange}
              min="0"
              step="0.01"
            />
          </div>
        </div>
      </div>

      {loading && (
        <div className="text-center py-10">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading products...</p>
        </div>
      )}

      {error && (
        <div className="text-center py-10 text-red-600">
          <p className="font-semibold text-lg">Error loading products:</p>
          <p>{error}</p>
          <p className="text-sm text-gray-500 mt-2">Please ensure the backend server is running.</p>
        </div>
      )}

      {!loading && !error && products.length === 0 && (
        <p className="text-center text-gray-600 py-10">No products found matching your criteria.</p>
      )}

      {!loading && !error && products.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map(product => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Products;