import React, { useState, useEffect } from 'react';
import { adminAPI } from '../utils/api';
import { User, CheckCircle, XCircle, FileText, Search, Filter } from 'lucide-react';

const AdminUserManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterRole, setFilterRole] = useState('');
  const [filterVerified, setFilterVerified] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = {
        role: filterRole,
        isVerified: filterVerified,
        search: searchTerm
      };
      const response = await adminAPI.getUsers(params);
      setUsers(response.data);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      setError(err.response?.data?.message || err.message || 'Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [filterRole, filterVerified, searchTerm]);

  const handleVerifyToggle = async (userId, currentStatus) => {
    if (window.confirm(`Are you sure you want to ${currentStatus ? 'unverify' : 'verify'} this user?`)) {
      try {
        await adminAPI.verifyUser(userId, !currentStatus);
        fetchUsers(); // Re-fetch users to update the list
      } catch (err) {
        console.error('Failed to update verification status:', err);
        alert(err.response?.data?.message || 'Failed to update verification status.');
      }
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    if (window.confirm(`Are you sure you want to change this user's role to ${newRole}?`)) {
      try {
        await adminAPI.updateUserRole(userId, newRole);
        fetchUsers(); // Re-fetch users to update the list
      } catch (err) {
        console.error('Failed to update user role:', err);
        alert(err.response?.data?.message || 'Failed to update user role.');
      }
    }
  };

  const getRoleDisplayName = (role) => {
    switch (role) {
      case 'consumer': return 'Consumer';
      case 'electrician': return 'Professional Electrician';
      case 'seller': return 'Seller';
      case 'admin': return 'Administrator';
      default: return 'User';
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-8 text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading users...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 text-center text-red-600">
        <p className="font-semibold text-lg">Error loading users:</p>
        <p>{error}</p>
        <p className="text-sm text-gray-500 mt-2">Please ensure the backend server is running and you have admin privileges.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Admin: User Management</h2>

      <div className="card p-6 mb-8">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Filter Users</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="search" className="block text-sm font-medium text-gray-700 mb-1">Search</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Search className="h-5 w-5 text-gray-400" /></div>
              <input
                type="text"
                id="search"
                className="input pl-10"
                placeholder="Name, Email, Company, License..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="filterRole" className="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><Filter className="h-5 w-5 text-gray-400" /></div>
              <select
                id="filterRole"
                className="input pl-10"
                value={filterRole}
                onChange={(e) => setFilterRole(e.target.value)}
              >
                <option value="">All Roles</option>
                <option value="consumer">Consumer</option>
                <option value="electrician">Electrician</option>
                <option value="seller">Seller</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="filterVerified" className="block text-sm font-medium text-gray-700 mb-1">Verification Status</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"><CheckCircle className="h-5 w-5 text-gray-400" /></div>
              <select
                id="filterVerified"
                className="input pl-10"
                value={filterVerified}
                onChange={(e) => setFilterVerified(e.target.value)}
              >
                <option value="">All</option>
                <option value="0">Pending Verification</option>
                <option value="1">Verified</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {users.length === 0 && (
        <p className="text-center text-gray-600 py-10">No users found matching your criteria.</p>
      )}

      {users.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company/License</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Verified</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">License Doc</th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {users.map((user) => (
                <tr key={user.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {user.firstName} {user.lastName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <select
                      value={user.role}
                      onChange={(e) => handleRoleChange(user.id, e.target.value)}
                      className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm rounded-md"
                    >
                      <option value="consumer">Consumer</option>
                      <option value="electrician">Electrician</option>
                      <option value="seller">Seller</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.companyName && <p>Comp: {user.companyName}</p>}
                    {user.licenseNumber && <p>Lic: {user.licenseNumber}</p>}
                    {!user.companyName && !user.licenseNumber && '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {user.isVerified ? (
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                        Verified
                      </span>
                    ) : (
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                        Pending
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.licenseDocumentPath ? (
                      <a
                        href={`/${user.licenseDocumentPath}`} // Assuming uploads are served from root
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-600 hover:text-primary-900 flex items-center"
                      >
                        <FileText className="h-4 w-4 mr-1" /> View
                      </a>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    {user.role === 'electrician' && (
                      <button
                        onClick={() => handleVerifyToggle(user.id, user.isVerified)}
                        className={`btn btn-sm ${user.isVerified ? 'btn-secondary' : 'btn-primary'} mr-2`}
                      >
                        {user.isVerified ? 'Unverify' : 'Verify'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}\
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminUserManagement;