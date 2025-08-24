import React, { useState, useEffect } from 'react';
import { orderAPI } from '../utils/api';
import { Link } from 'react-router-dom';
import { Package, Calendar, DollarSign, ShoppingBag, FileText } from 'lucide-react'; // Import FileText for PDF

const SellerOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchSellerOrders = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await orderAPI.getSellerOrders(); // This fetches orders containing seller's products
        setOrders(response.data.orders);
      } catch (err) {
        console.error('Failed to fetch seller orders:', err);
        setError(err.response?.data?.message || err.message || 'Failed to load seller orders. Please try again later.');
      } finally {
        setLoading(false);
      }
    };
    fetchSellerOrders();
  }, []);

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

  const handleExportAllSalesPdf = async () => {
    try {
      const response = await orderAPI.exportSellerOrdersPdf();
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `seller_sales_report_${new Date().toISOString().slice(0,10)}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Failed to export sales report PDF:', err);
      alert('Failed to export sales report to PDF. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading your sales orders...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 text-center text-red-600">
        <p className="font-semibold text-lg">Error loading sales orders:</p>
        <p>{error}</p>
        <p className="text-sm text-gray-500 mt-2">Please ensure the backend server is running and you are logged in as a seller.</p>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="container mx-auto p-8 text-center">
        <ShoppingBag className="h-24 w-24 text-gray-300 mx-auto mb-6" />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">No sales orders found</h2>
        <p className="text-gray-600 mb-6">It looks like no one has ordered your products yet.</p>
        <Link to="/seller/add-product" className="btn btn-primary">
          Add Your First Product
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">My Sales Orders</h2>
      
      <div className="flex justify-end mb-6">
        <button
          onClick={handleExportAllSalesPdf}
          className="btn btn-secondary flex items-center space-x-2"
        >
          <FileText className="h-5 w-5" />
          <span>Export All Sales to PDF</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {orders.map(order => (
          <div key={order.id} className="card p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center">
            <div className="mb-4 sm:mb-0">
              <h3 className="text-lg font-semibold text-gray-900 mb-1">Order #{order.id}</h3>
              <p className="text-sm text-gray-600 flex items-center">
                <Calendar className="h-4 w-4 mr-1 text-gray-500" />
                {new Date(order.createdAt).toLocaleDateString()}
              </p>
              <p className="text-sm text-gray-600 flex items-center mt-1">
                <DollarSign className="h-4 w-4 mr-1 text-gray-500" />
                Total Order Value: ${order.totalAmount.toFixed(2)}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-2 sm:space-y-0 sm:space-x-4">
              <span className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${getStatusColor(order.status)}`}>
                {order.status}
              </span>
              {/* Link to seller-specific order details */}
              <Link to={`/seller/orders/${order.id}`} className="btn btn-secondary text-sm">
                View Details
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SellerOrders;