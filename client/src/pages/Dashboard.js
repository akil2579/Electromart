import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { authAPI } from '../utils/api';
import { User, Package, ShoppingCart, Settings, Shield, CheckCircle, Zap, PlusSquare, DollarSign, TrendingUp, ShieldCheck, Boxes, Home, PencilRuler } from 'lucide-react'; // NEW: Import PencilRuler icon

const Dashboard = () => {
  const { user } = useAuth();
  const [sellerAnalytics, setSellerAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  useEffect(() => {
    if (user && (user.role === 'seller' || user.role === 'admin')) {
      const fetchAnalytics = async () => {
        try {
          setLoadingAnalytics(true);
          const response = await authAPI.getSellerAnalytics();
          setSellerAnalytics(response.data);
        } catch (err) {
          console.error('Failed to fetch seller analytics:', err);
          // Handle error, maybe set an error state for analytics
        } finally {
          setLoadingAnalytics(false);
        }
      };
      fetchAnalytics();
    }
  }, [user]);

  if (!user) {
    return (
      <div className="container mx-auto p-8 text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Access Denied</h2>
        <p className="text-gray-600 mb-6">Please log in to view your dashboard.</p>
        <Link to="/login" className="btn btn-primary">
          Login
        </Link>
      </div>
    );
  }

  const getRoleDisplayName = (role) => {
    switch (role) {
      case 'consumer': return 'Consumer';
      case 'electrician': return 'Professional Electrician';
      case 'seller': return 'Seller';
      case 'admin': return 'Administrator';
      default: return 'User';
    }
  };

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Welcome, {user.firstName}!</h2>
      
      <div className="card p-6 mb-8">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Account Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-gray-700">
          <p><strong>Name:</strong> {user.firstName} {user.lastName}</p>
          <p><strong>Email:</strong> {user.email}</p>
          <p><strong>Role:</strong> {getRoleDisplayName(user.role)}</p>
          {user.role === 'electrician' && user.isVerified && (
            <p className="text-green-600 font-semibold">
              <CheckCircle className="inline-block h-5 w-5 mr-1" /> Verified Electrician
            </p>
          )}
          {user.role === 'electrician' && !user.isVerified && (
            <p className="text-yellow-600 font-semibold">
              <Settings className="inline-block h-5 w-5 mr-1" /> Electrician account pending verification
            </p>
          )}
          {user.companyName && <p><strong>Company:</strong> {user.companyName}</p>}
        </div>
      </div>

      {/* Seller Analytics Section */}
      {(user.role === 'seller' || user.role === 'admin') && (
        <div className="mb-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-6">Your Sales Performance</h3>
          {loadingAnalytics ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto"></div>
              <p className="mt-2 text-gray-600">Loading sales data...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="card p-6 text-center">
                <DollarSign className="h-12 w-12 text-green-500 mx-auto mb-3" />
                <p className="text-sm text-gray-600">Total Revenue</p>
                <p className="text-2xl font-bold text-gray-900">${sellerAnalytics?.totalRevenue?.toFixed(2) || '0.00'}</p>
              </div>
              <div className="card p-6 text-center">
                <Package className="h-12 w-12 text-blue-500 mx-auto mb-3" />
                <p className="text-sm text-gray-600">Total Orders</p>
                <p className="text-2xl font-bold text-gray-900">{sellerAnalytics?.totalOrders || 0}</p>
              </div>
              <div className="card p-6 text-center">
                <ShoppingCart className="h-12 w-12 text-purple-500 mx-auto mb-3" />
                <p className="text-sm text-gray-600">Products Sold</p>
                <p className="text-2xl font-bold text-gray-900">{sellerAnalytics?.totalProductsSold || 0}</p>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link to="/orders" className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow">
          <Package className="h-10 w-10 text-primary-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">My Purchases</h3>
            <p className="text-gray-600 text-sm">Track your past and current orders as a buyer.</p>
          </div>
        </Link>

        <Link to="/cart" className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow">
          <ShoppingCart className="h-10 w-10 text-primary-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">My Cart</h3>
            <p className="text-gray-600 text-sm">Review items in your shopping cart.</p>
          </div>
        </Link>

        {/* Link to Upload Home Plan */}
        <Link to="/upload-home-plan" className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow">
          <Home className="h-10 w-10 text-primary-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Upload Home Plan</h3>
            <p className="text-gray-600 text-sm">Upload your electrical blueprints for future reference.</p>
          </div>
        </Link>

        {/* NEW: Link to Draw Electrical Plan */}
        <Link to="/draw-electrical-plan" className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow">
          <PencilRuler className="h-10 w-10 text-primary-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Draw Electrical Plan</h3>
            <p className="text-gray-600 text-sm">Sketch out your electrical layouts and save them.</p>
          </div>
        </Link>

        {user.role === 'electrician' && (
          <div className="card p-6 flex items-center space-x-4 bg-electric-50 border-electric-200">
            <Zap className="h-10 w-10 text-electric-600" />
            <div>
              <h3 className="text-lg font-semibold text-electric-900">Pro Pricing</h3>
              <p className="text-electric-800 text-sm">Enjoy exclusive discounts on all products.</p>
            </div>
          </div>
        )}

        {(user.role === 'seller' || user.role === 'admin') && (
          <>
            <Link to="/seller/products" className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow bg-purple-50 border-purple-200">
              <Boxes className="h-10 w-10 text-purple-600" />
              <div>
                <h3 className="text-lg font-semibold text-purple-900">My Products</h3>
                <p className="text-purple-800 text-sm">Manage your listed products.</p>
              </div>
            </Link>
            <Link to="/seller/add-product" className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow bg-blue-50 border-blue-200">
              <PlusSquare className="h-10 w-10 text-blue-600" />
              <div>
                <h3 className="text-lg font-semibold text-blue-900">Add New Product</h3>
                <p className="text-blue-800 text-sm">List new items for sale in your store.</p>
              </div>
            </Link>
            <Link to="/seller/orders" className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow bg-green-50 border-green-200">
              <DollarSign className="h-10 w-10 text-green-600" />
              <div>
                <h3 className="text-lg font-semibold text-green-900">My Sales Orders</h3>
                <p className="text-green-800 text-sm">Track orders placed for your products.</p>
              </div>
            </Link>
          </>
        )}

        {user.role === 'admin' && (
          <Link to="/admin/dashboard" className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow bg-red-50 border-red-200">
            <ShieldCheck className="h-10 w-10 text-red-600" />
            <div>
              <h3 className="text-lg font-semibold text-red-900">Admin Panel</h3>
              <p className="text-red-800 text-sm">Access full administrative controls.</p>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
};

export default Dashboard;