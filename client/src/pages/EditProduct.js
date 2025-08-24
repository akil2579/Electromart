import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { productAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import ProductForm from '../components/ProductForm'; // Import the reusable form

const EditProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [product, setProduct] = useState(null);
  const [loadingProduct, setLoadingProduct] = useState(true);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoadingProduct(true);
        setError(null);
        const response = await productAPI.getProduct(id);
        
        // Check if the logged-in user is the seller of this product or an admin
        if (user.role === 'seller' && response.data.sellerId !== user.userId) {
          setError('Forbidden: You do not have permission to edit this product.');
          setProduct(null); // Clear product data if unauthorized
          return;
        }
        setProduct(response.data);
      } catch (err) {
        console.error('Failed to fetch product for editing:', err);
        setError(err.response?.data?.message || err.message || 'Failed to load product for editing.');
      } finally {
        setLoadingProduct(false);
      }
    };
    if (user) { // Only fetch if user is loaded
      fetchProduct();
    }
  }, [id, user]); // Depend on user to ensure auth context is ready

  const handleUpdateProductSubmit = async (productData) => {
    setLoadingSubmit(true);
    setError(null);
    setSuccess(null);

    try {
      await productAPI.updateProduct(id, productData);
      setSuccess('Product updated successfully! Redirecting...');
      setTimeout(() => navigate('/seller/products'), 2000); // Redirect to seller's product list
    } catch (err) {
      console.error('Failed to update product:', err);
      setError(err.response?.data?.message || err.message || 'Failed to update product. Please check your input.');
    } finally {
      setLoadingSubmit(false);
    }
  };

  if (loadingProduct) {
    return (
      <div className="container mx-auto p-8 text-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading product for editing...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-8 text-center text-red-600">
        <p className="font-semibold text-lg">Error:</p>
        <p>{error}</p>
        <p className="text-sm text-gray-500 mt-2">Please ensure the backend server is running and you have appropriate permissions.</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto p-8 text-center text-gray-600">
        Product not found or you do not have permission to edit it.
      </div>
    );
  }

  return (
    <ProductForm
      formTitle={`Edit Product: ${product.name}`}
      initialData={product}
      onSubmit={handleUpdateProductSubmit}
      loading={loadingSubmit}
      error={error}
      success={success}
    />
  );
};

export default EditProduct;