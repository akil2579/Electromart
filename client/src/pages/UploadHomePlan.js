import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI } from '../utils/api';
import { Upload, Home, FileText, Trash2, Eye } from 'lucide-react';

const UploadHomePlan = () => {
  const { user } = useAuth();
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [homePlans, setHomePlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [fetchError, setFetchError] = useState(null);

  const fetchHomePlans = async () => {
    if (!user) return;
    setLoadingPlans(true);
    setFetchError(null);
    try {
      const response = await authAPI.getUserHomePlans();
      setHomePlans(response.data);
    } catch (err) {
      console.error('Failed to fetch home plans:', err);
      setFetchError(err.response?.data?.message || err.message || 'Failed to load your home plans.');
    } finally {
      setLoadingPlans(false);
    }
  };

  useEffect(() => {
    fetchHomePlans();
  }, [user]);

  const handleFileChange = (e) => {
    setSelectedFile(e.target.files[0]);
    setUploadError(null);
    setUploadSuccess(null);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setUploadError('Please select a file to upload.');
      return;
    }

    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    const formData = new FormData();
    formData.append('homePlan', selectedFile);

    try {
      const response = await authAPI.uploadHomePlan(formData);
      setUploadSuccess(response.data.message);
      setSelectedFile(null); // Clear selected file
      fetchHomePlans(); // Refresh the list of uploaded plans
    } catch (err) {
      console.error('Upload failed:', err);
      setUploadError(err.response?.data?.message || err.message || 'Failed to upload home plan.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePlan = async (planId, fileName) => {
    if (window.confirm(`Are you sure you want to delete "${fileName}"? This action cannot be undone.`)) {
      try {
        await authAPI.deleteHomePlan(planId);
        alert('Home plan deleted successfully!');
        fetchHomePlans(); // Refresh the list
      } catch (err) {
        console.error('Failed to delete home plan:', err);
        alert(err.response?.data?.message || 'Failed to delete home plan.');
      }
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto p-8 text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Access Denied</h2>
        <p className="text-gray-600 mb-6">Please log in to upload home plans.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Upload Home Plan</h2>

      <div className="card p-6 mb-8 max-w-2xl mx-auto">
        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
          <Upload className="h-6 w-6 mr-2 text-primary-600" /> Upload New Plan
        </h3>
        <p className="text-gray-600 mb-4">
          Upload your home's electrical plan (JPG, PNG, PDF) here. This feature is currently for storage only and does not perform automatic analysis.
        </p>
        <form onSubmit={handleUpload} className="space-y-4">
          <div>
            <label htmlFor="homePlan" className="block text-sm font-medium text-gray-700 mb-1">
              Select Home Plan Document
            </label>
            <input
              type="file"
              id="homePlan"
              name="homePlan"
              accept=".jpg,.jpeg,.png,.pdf"
              onChange={handleFileChange}
              className="input file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
              required
            />
            <p className="mt-1 text-xs text-gray-500">Accepted formats: JPG, PNG, PDF (Max 10MB)</p>
          </div>
          {uploadError && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative" role="alert">
              <strong className="font-bold">Error!</strong>
              <span className="block sm:inline"> {uploadError}</span>
            </div>
          )}
          {uploadSuccess && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative" role="alert">
              <strong className="font-bold">Success!</strong>
              <span className="block sm:inline"> {uploadSuccess}</span>
            </div>
          )}
          <button
            type="submit"
            className="btn btn-primary w-full flex items-center justify-center space-x-2"
            disabled={uploading}
          >
            {uploading ? (
              <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <Upload className="h-5 w-5" />
            )}
            <span>{uploading ? 'Uploading...' : 'Upload Plan'}</span>
          </button>
        </form>
      </div>

      <div className="card p-6 max-w-2xl mx-auto">
        <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center">
          <Home className="h-6 w-6 mr-2 text-primary-600" /> Your Uploaded Home Plans
        </h3>
        {loadingPlans && (
          <div className="text-center py-4">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading your plans...</p>
          </div>
        )}
        {fetchError && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
            <strong className="font-bold">Error!</strong>
            <span className="block sm:inline"> {fetchError}</span>
          </div>
        )}
        {!loadingPlans && !fetchError && homePlans.length === 0 && (
          <p className="text-gray-600 text-center py-4">No home plans uploaded yet.</p>
        )}
        {!loadingPlans && !fetchError && homePlans.length > 0 && (
          <div className="space-y-4">
            {homePlans.map(plan => (
              <div key={plan.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-md bg-gray-50">
                <div className="flex items-center space-x-3">
                  <FileText className="h-5 w-5 text-gray-500" />
                  <div>
                    <p className="font-medium text-gray-900">{plan.fileName}</p>
                    <p className="text-sm text-gray-500">Uploaded: {new Date(plan.uploadDate).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <a
                    href={`/${plan.filePath}`} // Assuming uploads are served from root
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-600 hover:text-primary-900 p-2 rounded-full hover:bg-primary-50 transition-colors"
                    title="View Document"
                  >
                    <Eye className="h-5 w-5" />
                  </a>
                  <button
                    onClick={() => handleDeletePlan(plan.id, plan.fileName)}
                    className="text-red-600 hover:text-red-800 p-2 rounded-full hover:bg-red-50 transition-colors"
                    title="Delete Document"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadHomePlan;