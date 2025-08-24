import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../utils/api';
import { Users, Package, ShoppingCart, DollarSign, TrendingUp, CheckCircle, FileText, Tag, ListOrdered, Ruler, Building2, Palette, List } from 'lucide-react'; // NEW: Import List for Categories

const AdminDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await adminAPI.getAdminAnalytics();
        setAnalytics(response.data);
      } catch (err) {
        console.error('Failed to fetch admin analytics:', err);
        setError(err.response?.data?.message || err.message || 'Failed to load analytics data.');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto p-8 text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading admin dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 text-center text-red-600">
        <p className="font-semibold text-lg">Error loading dashboard:</p>
        <p>{error}</p>
        <p className="text-sm text-gray-500 mt-2">Please ensure the backend server is running and you have admin privileges.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Admin Dashboard</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="card p-6 text-center">
          <DollarSign className="h-12 w-12 text-green-500 mx-auto mb-3" />
          <p className="text-sm text-gray-600">Total Revenue</p>
          <p className="text-2xl font-bold text-gray-900">
            ${analytics?.totalRevenue?.toFixed(2) || '0.00'}
          </p>
        </div>
        <div className="card p-6 text-center">
          <ListOrdered className="h-12 w-12 text-blue-500 mx-auto mb-3" />
          <p className="text-sm text-gray-600">Total Orders</p>
          <p className="text-2xl font-bold text-gray-900">{analytics?.totalOrders || 0}</p>
        </div>
        <div className="card p-6 text-center">
          <Users className="h-12 w-12 text-purple-500 mx-auto mb-3" />
          <p className="text-sm text-gray-600">Total Users</p>
          <p className="text-2xl font-bold text-gray-900">{analytics?.totalUsers || 0}</p>
        </div>
        <div className="card p-6 text-center">
          <Package className="h-12 w-12 text-orange-500 mx-auto mb-3" />
          <p className="text-sm text-gray-600">Active Products</p>
          <p className="text-2xl font-bold text-gray-900">{analytics?.totalProducts || 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/admin/users"
          className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow"
        >
          <Users className="h-10 w-10 text-primary-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Manage Users</h3>
            <p className="text-gray-600 text-sm">
              Approve electricians, manage roles.{' '}
              {analytics?.unverifiedElectricians > 0 && (
                <span className="text-yellow-600 font-semibold">
                  ({analytics.unverifiedElectricians} pending)
                </span>
              )}
            </p>
          </div>
        </Link>

        <Link
          to="/admin/orders"
          className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow"
        >
          <ShoppingCart className="h-10 w-10 text-primary-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Manage Orders</h3>
            <p className="text-gray-600 text-sm">
              View all customer orders and update statuses.
            </p>
          </div>
        </Link>

        <Link
          to="/admin/products/discounts"
          className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow"
        >
          <Tag className="h-10 w-10 text-primary-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              Manage Product Discounts
            </h3>
            <p className="text-gray-600 text-sm">
              Adjust electrician pricing for products.
            </p>
          </div>
        </Link>

        <Link
          to="/admin/measurement-units"
          className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow"
        >
          <Ruler className="h-10 w-10 text-primary-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Measurement Units</h3>
            <p className="text-gray-600 text-sm">
              Define and manage product measurement types.
            </p>
          </div>
        </Link>

        <Link
          to="/admin/brands"
          className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow"
        >
          <Building2 className="h-10 w-10 text-primary-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Manage Brands</h3>
            <p className="text-gray-600 text-sm">
              Add, edit, or delete product brand names.
            </p>
          </div>
        </Link>

        <Link
          to="/admin/colors"
          className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow"
        >
          <Palette className="h-10 w-10 text-primary-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Manage Colors</h3>
            <p className="text-gray-600 text-sm">Add, edit, or delete product colors.</p>
          </div>
        </Link>

        {/* NEW: Link to Admin Categories */}
        <Link
          to="/admin/categories"
          className="card p-6 flex items-center space-x-4 hover:shadow-lg transition-shadow"
        >
          <List className="h-10 w-10 text-primary-600" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Manage Categories</h3>
            <p className="text-gray-600 text-sm">
              Add, edit, or delete product categories.
            </p>
          </div>
        </Link>
      </div>
    </div>
  );
};

export default AdminDashboard;