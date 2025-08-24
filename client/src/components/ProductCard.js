import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { ShoppingCart, Zap } from 'lucide-react';

const ProductCard = ({ product }) => {
  const { user } = useAuth();
  const { addToCart } = useCart();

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

  const handleAddToCart = async (e) => {
    e.preventDefault();
    if (!user) return;
    
    const result = await addToCart(product.id);
    if (!result.success) {
      alert(result.message);
    }
  };

  return (
    <div className="card overflow-hidden hover:shadow-md transition-shadow duration-200">
      <Link to={`/products/${product.id}`}>
        <div className="aspect-w-16 aspect-h-9 bg-gray-200">
          {product.imageUrl ? (
            <img 
              src={product.imageUrl} 
              alt={product.name}
              className="w-full h-48 object-cover"
            />
          ) : (
            <div className="w-full h-48 bg-gradient-to-br from-primary-100 to-electric-100 flex items-center justify-center">
              <Zap className="h-12 w-12 text-primary-400" />
            </div>
          )}
        </div>
      </Link>
      
      <div className="p-4">
        <div className="mb-2">
          <span className="text-xs text-gray-500 uppercase tracking-wide">
            {product.categoryName}
          </span>
        </div>
        
        <Link to={`/products/${product.id}`}>
          <h3 className="text-lg font-semibold text-gray-900 mb-2 hover:text-primary-600 transition-colors">
            {product.name}
          </h3>
        </Link>
        
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">
          {product.description}
        </p>
        
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <span className="text-xl font-bold text-gray-900">
              ${getPrice().toFixed(2)}
            </span>
            
            {getDiscountPercentage() > 0 && (
              <>
                <span className="text-sm text-gray-500 line-through">
                  ${product.basePrice.toFixed(2)}
                </span>
                <span className="text-xs bg-electric-100 text-electric-800 px-2 py-1 rounded-full">
                  -{getDiscountPercentage()}%
                </span>
              </>
            )}
          </div>
          
          {user?.role === 'electrician' && product.electricianPrice && (
            <span className="text-xs bg-electric-500 text-white px-2 py-1 rounded-full">
              PRO PRICE
            </span>
          )}
        </div>
        
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">
            SKU: {product.sku}
          </span>
          
          <span className={`text-xs px-2 py-1 rounded-full ${
            product.stockQuantity > 10 
              ? 'bg-green-100 text-green-800' 
              : product.stockQuantity > 0 
                ? 'bg-yellow-100 text-yellow-800' 
                : 'bg-red-100 text-red-800'
          }`}>
            {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : 'Out of stock'}
          </span>
        </div>
        
        {user && product.stockQuantity > 0 && (
          <button
            onClick={handleAddToCart}
            className="w-full mt-3 btn btn-primary flex items-center justify-center space-x-2"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Add to Cart</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default ProductCard;