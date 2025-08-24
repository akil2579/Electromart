import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Products from './pages/Products';
import ProductDetail from './pages/ProductDetail';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import Orders from './pages/Orders';
import OrderDetails from './pages/OrderDetails';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ProtectedRoute from './components/ProtectedRoute';
import AddProduct from './pages/AddProduct';
import EditProduct from './pages/EditProduct';
import SellerProducts from './pages/SellerProducts';
import SellerOrders from './pages/SellerOrders';
import SellerOrderDetails from './pages/SellerOrderDetails';
import AdminUserManagement from './pages/AdminUserManagement';
import AdminDashboard from './pages/AdminDashboard';
import AdminProductDiscount from './pages/AdminProductDiscount';
import AdminOrderManagement from './pages/AdminOrderManagement';
import AdminMeasurementUnits from './pages/AdminMeasurementUnits';
import AdminBrands from './pages/AdminBrands';
import AdminColors from './pages/AdminColors';
import AdminCategories from './pages/AdminCategories';
import UploadHomePlan from './pages/UploadHomePlan';
import DrawElectricalPlan from './pages/DrawElectricalPlan'; // NEW: Import DrawElectricalPlan

function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <div className="min-h-screen bg-gray-50">
            <Navbar />
            <main>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/products" element={<Products />} />
                <Route path="/products/:id" element={<ProductDetail />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                
                <Route path="/cart" element={
                  <ProtectedRoute>
                    <Cart />
                  </ProtectedRoute>
                } />
                
                <Route path="/checkout" element={
                  <ProtectedRoute>
                    <Checkout />
                  </ProtectedRoute>
                } />
                
                <Route path="/orders" element={
                  <ProtectedRoute>
                    <Orders />
                  </ProtectedRoute>
                } />
                <Route path="/orders/:id" element={
                  <ProtectedRoute>
                    <OrderDetails />
                  </ProtectedRoute>
                } />
                
                <Route path="/dashboard" element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                } />

                {/* Home Plan Upload Route */}
                <Route path="/upload-home-plan" element={
                  <ProtectedRoute>
                    <UploadHomePlan />
                  </ProtectedRoute>
                } />

                {/* NEW: Electrical Drawing Tool Route */}
                <Route path="/draw-electrical-plan" element={
                  <ProtectedRoute>
                    <DrawElectricalPlan />
                  </ProtectedRoute>
                } />

                {/* Seller Routes */}
                <Route path="/seller/add-product" element={
                  <ProtectedRoute roles={['seller', 'admin']}>
                    <AddProduct />
                  </ProtectedRoute>
                } />
                <Route path="/seller/edit-product/:id" element={
                  <ProtectedRoute roles={['seller', 'admin']}>
                    <EditProduct />
                  </ProtectedRoute>
                } />
                <Route path="/seller/products" element={
                  <ProtectedRoute roles={['seller', 'admin']}>
                    <SellerProducts />
                  </ProtectedRoute>
                } />
                <Route path="/seller/orders" element={
                  <ProtectedRoute roles={['seller', 'admin']}>
                    <SellerOrders />
                  </ProtectedRoute>
                } />
                <Route path="/seller/orders/:id" element={
                  <ProtectedRoute roles={['seller', 'admin']}>
                    <SellerOrderDetails />
                  </ProtectedRoute>
                } />
                
                {/* Admin Routes */}
                <Route path="/admin/dashboard" element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                } />
                <Route path="/admin/users" element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminUserManagement />
                  </ProtectedRoute>
                } />
                <Route path="/admin/products/discounts" element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminProductDiscount />
                  </ProtectedRoute>
                } />
                <Route path="/admin/orders" element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminOrderManagement />
                  </ProtectedRoute>
                } />
                <Route path="/admin/measurement-units" element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminMeasurementUnits />
                  </ProtectedRoute>
                } />
                <Route path="/admin/brands" element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminBrands />
                  </ProtectedRoute>
                } />
                <Route path="/admin/colors" element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminColors />
                  </ProtectedRoute>
                } />
                <Route path="/admin/categories" element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminCategories />
                  </ProtectedRoute>
                } />

              </Routes>
            </main>
          </div>
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}

export default App;