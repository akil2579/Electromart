import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { ShoppingCart, Zap, CheckCircle, Tag, Palette } from 'lucide-react'; // Added Palette icon for color

const ProductDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart } = useCart();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        const response = await productAPI.getProduct(id);
        setProduct(response.data);
      } catch (err) {
        console.error('Failed to fetch product:', err);
        setError(err.message || 'Failed to load product details.');
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  const getPrice = () => {
    if (user?.role === 'electrician' && product.electricianPrice) {
      return product.electricianPrice;
    }
    return product.basePrice;
  };

  const getDiscountPercentage = () => {
    if (user?.role === 'electrician' && product.electricianPrice) {
      return Math.round(((product.basePrice - product.electricianPrice) / product.basePrice) * 100);
    }
    return 0;
  };

  const handleAddToCart = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (product.stockQuantity === 0) {
      alert('This product is out of stock.');
      return;
    }
    if (quantity > product.stockQuantity) {
      alert(`Cannot add ${quantity} items. Only ${product.stockQuantity} in stock.`);
      return;
    }

    const result = await addToCart(product.id, quantity);
    if (result.success) {
      alert('Product added to cart!');
    } else {
      alert(result.message);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading product details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 text-center text-red-600">
        <p className="font-semibold text-lg">Error loading product:</p>
        <p>{error}</p>
        <p className="text-sm text-gray-500 mt-2">Please ensure the backend server is running and the product ID is valid.</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto p-8 text-center text-gray-600">
        Product not found.
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <div className="bg-white rounded-lg shadow-md overflow-hidden md:flex">
        <div className="md:w-1/2 p-6 flex items-center justify-center bg-gray-100">
          {product.imageUrl ? (
            <img 
              src={product.imageUrl} 
              alt={product.name}
              className="max-h-96 object-contain"
            />
          ) : (
            <div className="w-full h-64 bg-gradient-to-br from-primary-100 to-electric-100 flex items-center justify-center">
              <Zap className="h-24 w-24 text-primary-400" />
            </div>
          )}
        </div>
        <div className="md:w-1/2 p-6">
          <span className="text-sm text-gray-500 uppercase tracking-wide mb-2 block">
            {product.categoryName}
          </span>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">{product.name}</h1>
          <p className="text-gray-700 mb-6">{product.description}</p>

          {product.brandName && (
            <p className="text-gray-600 text-sm mb-2 flex items-center">
              <Tag className="h-4 w-4 mr-1 text-gray-500" />
              <strong>Brand:</strong> {product.brandName}
            </p>
          )}

          {/* NEW: Display Color Name and Swatch */}
          {product.colorName && (
            <p className="text-gray-600 text-sm mb-2 flex items-center">
              <Palette className="h-4 w-4 mr-1 text-gray-500" />
              <strong>Color:</strong> {product.colorName}
              {product.colorHexCode && (
                <span
                  className="ml-2 w-5 h-5 rounded-full border border-gray-300"
                  style={{ backgroundColor: product.colorHexCode }}
                  title={product.colorName}
                ></span>
              )}
            </p>
          )}

          <div className="flex items-center mb-4">
            <span className="text-4xl font-bold text-gray-900 mr-3">
              ${getPrice().toFixed(2)}
            </span>
            {getDiscountPercentage() > 0 && (
              <>
                <span className="text-lg text-gray-500 line-through mr-2">
                  ${product.basePrice.toFixed(2)}
                </span>
                <span className="text-sm bg-electric-100 text-electric-800 px-3 py-1 rounded-full font-semibold">
                  -{getDiscountPercentage()}% PRO DISCOUNT
                </span>
              </>
            )}
          </div>

          <div className="mb-6">
            <p className="text-gray-600 text-sm mb-2">SKU: {product.sku}</p>
            <p className={`text-sm font-semibold ${
              product.stockQuantity > 10 
                ? 'text-green-600' 
                : product.stockQuantity > 0 
                  ? 'text-yellow-600' 
                  : 'text-red-600'
            }`}>
              {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : 'Out of stock'}
            </p>
          </div>

          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-2">Specifications:</h3>
            {product.specifications && product.specifications.length > 0 ? (
              <ul className="list-disc list-inside text-gray-700 text-sm">
                {product.specifications.map((spec, index) => (
                  <li key={index}>
                    <span className="font-medium capitalize">{spec.key}:</span> {spec.value} {spec.displayUnit}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-600 text-sm">No specifications available.</p>
            )}
          </div>

          {product.stockQuantity > 0 && (
            <div className="flex items-center space-x-4 mb-6">
              <label htmlFor="quantity" className="font-medium text-gray-700">Quantity:</label>
              <input
                type="number"
                id="quantity"
                min="1"
                max={product.stockQuantity}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Math.min(product.stockQuantity, parseInt(e.target.value) || 1)))}
                className="input w-24 text-center"
              />
              <button
                onClick={handleAddToCart}
                className="btn btn-primary flex items-center space-x-2"
              >
                <ShoppingCart className="h-5 w-5" />
                <span>Add to Cart</span>
              </button>
            </div>
          )}

          {user?.role === 'electrician' && (
            <div className="bg-electric-50 text-electric-800 p-4 rounded-md flex items-start space-x-3">
              <CheckCircle className="h-5 w-5 flex-shrink-0 mt-1" />
              <div>
                <h4 className="font-semibold">Electrician Pricing Applied!</h4>
                <p className="text-sm">You are seeing your special professional discount on this product.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;