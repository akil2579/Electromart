import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { productAPI } from '../utils/api';
import ProductForm from '../components/ProductForm'; // Import the reusable form

const AddProduct = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleAddProductSubmit = async (productData) => {
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await productAPI.createProduct(productData);
      setSuccess('Product added successfully! Redirecting...');
      setTimeout(() => navigate('/seller/products'), 2000); // Redirect to seller's product list
    } catch (err) {
      console.error('Failed to add product:', err);
      setError(err.response?.data?.message || err.message || 'Failed to add product. Please check your input.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProductForm
      formTitle="Add New Product"
      onSubmit={handleAddProductSubmit}
      loading={loading}
      error={error}
      success={success}
      initialData={{ isActive: true, minQuantity: 1 }} // Default values for new product
    />
  );
};

export default AddProduct;