import React from 'react';
import { useCart } from '../context/CartContext';
import { Link } from 'react-router-dom';
import { Trash2, ShoppingCart } from 'lucide-react';

const Cart = () => {
  const { cartItems, loading, updateQuantity, removeFromCart, getTotalPrice } = useCart();

  if (loading) {
    return (
      <div className="container mx-auto p-8 text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading cart...</p>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="container mx-auto p-8 text-center">
        <ShoppingCart className="h-24 w-24 text-gray-300 mx-auto mb-6" />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Your cart is empty</h2>
        <p className="text-gray-600 mb-6">Looks like you haven't added anything to your cart yet.</p>
        <Link to="/products" className="btn btn-primary">
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Your Shopping Cart</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="card p-6">
            {cartItems.map(item => (
              <div key={item.id} className="flex items-center border-b border-gray-200 py-4 last:border-b-0">
                <div className="w-24 h-24 flex-shrink-0 bg-gray-100 rounded-md overflow-hidden mr-4">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">No Image</div>
                  )}
                </div>
                <div className="flex-grow">
                  <Link to={`/products/${item.productId}`} className="text-lg font-semibold text-gray-900 hover:text-primary-600">
                    {item.name}
                  </Link>
                  <p className="text-gray-600 text-sm">SKU: {item.sku}</p>
                  <p className="text-primary-600 font-bold mt-1">${item.price.toFixed(2)}</p>
                </div>
                <div className="flex items-center space-x-4 ml-4">
                  <input
                    type="number"
                    min="1"
                    max={item.stockQuantity}
                    value={item.quantity}
                    onChange={(e) => updateQuantity(item.productId, parseInt(e.target.value) || 1)}
                    className="input w-20 text-center"
                  />
                  <button
                    onClick={() => removeFromCart(item.productId)}
                    className="text-red-600 hover:text-red-800 p-2 rounded-full hover:bg-red-50 transition-colors"
                    title="Remove item"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-4">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h3>
            <div className="flex justify-between items-center text-gray-700 mb-2">
              <span>Subtotal:</span>
              <span>${getTotalPrice().toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-gray-700 mb-4">
              <span>Shipping:</span>
              <span>Calculated at checkout</span>
            </div>
            <div className="border-t border-gray-200 pt-4 mt-4 flex justify-between items-center text-2xl font-bold text-gray-900">
              <span>Total:</span>
              <span>${getTotalPrice().toFixed(2)}</span>
            </div>
            <Link to="/checkout" className="btn btn-primary w-full mt-6">
              Proceed to Checkout
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;