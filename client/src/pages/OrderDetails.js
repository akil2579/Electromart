import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { orderAPI } from '../utils/api';
import { Package, Calendar, DollarSign, MapPin, ShoppingBag } from 'lucide-react';

const OrderDetails = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await orderAPI.getOrder(id);
        setOrder(response.data);
      } catch (err) {
        console.error('Failed to fetch order details:', err);
        setError(err.response?.data?.message || err.message || 'Failed to load order details. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'shipped': return 'bg-indigo-100 text-indigo-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading order details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 text-center text-red-600">
        <p className="font-semibold text-lg">Error loading order details:</p>
        <p>{error}</p>
        <p className="text-sm text-gray-500 mt-2">Please ensure the backend server is running and the order ID is valid.</p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto p-8 text-center text-gray-600">
        Order not found.
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Order Details #{order.id}</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <div className="card p-6 mb-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Order Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-700">
              <p className="flex items-center"><Calendar className="h-5 w-5 mr-2 text-gray-500" /> <strong>Date:</strong> {new Date(order.createdAt).toLocaleDateString()}</p>
              <p className="flex items-center"><DollarSign className="h-5 w-5 mr-2 text-gray-500" /> <strong>Total:</strong> ${order.totalAmount.toFixed(2)}</p>
              <p className="flex items-center"><ShoppingBag className="h-5 w-5 mr-2 text-gray-500" /> <strong>Status:</strong> <span className={`ml-2 px-3 py-1 rounded-full text-sm font-medium capitalize ${getStatusColor(order.status)}`}>{order.status}</span></p>
              <p><strong>Payment Method:</strong> {order.paymentMethod}</p>
            </div>
            {order.notes && (
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="font-semibold text-gray-800">Notes:</p>
                <p className="text-gray-700">{order.notes}</p>
              </div>
            )}
          </div>

          <div className="card p-6 mb-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Shipping & Billing</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-700">
              <div>
                <p className="font-semibold flex items-center mb-2"><MapPin className="h-5 w-5 mr-2 text-gray-500" /> Shipping Address:</p>
                <p className="whitespace-pre-wrap">{order.shippingAddress}</p>
              </div>
              <div>
                <p className="font-semibold flex items-center mb-2"><MapPin className="h-5 w-5 mr-2 text-gray-500" /> Billing Address:</p>
                <p className="whitespace-pre-wrap">{order.billingAddress}</p>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Items in this Order</h3>
            {order.items && order.items.length > 0 ? (
              order.items.map(item => (
                <div key={item.id} className="flex items-center border-b border-gray-200 py-4 last:border-b-0">
                  <div className="w-20 h-20 flex-shrink-0 bg-gray-100 rounded-md overflow-hidden mr-4">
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
                    <p className="text-primary-600 font-bold mt-1">{item.quantity} x ${item.price.toFixed(2)}</p>
                  </div>
                  <span className="font-bold text-gray-900">${(item.quantity * item.price).toFixed(2)}</span>
                </div>
              ))
            ) : (
              <p className="text-gray-600">No items found for this order.</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-4">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Need Help?</h3>
            <p className="text-gray-700 mb-4">
              If you have any questions about your order, please contact our support team.
            </p>
            <Link to="/contact" className="btn btn-secondary w-full">
              Contact Support
            </Link>
            <Link to="/orders" className="btn btn-secondary w-full mt-3">
              Back to All Orders
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetails;