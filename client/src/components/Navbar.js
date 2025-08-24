import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { 
  Zap, 
  ShoppingCart, 
  User, 
  LogOut, 
  Menu, 
  X,
  Package,
  PlusSquare,
  DollarSign,
  ShieldCheck,
  Ruler,
  Building2,
  Palette,
  List,
  Boxes,
  Home, 
  PencilRuler // NEW icon for Draw Electrical Plan
} from 'lucide-react';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { user, logout } = useAuth();
  const { getTotalItems } = useCart();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
    setShowUserMenu(false);
  };

  return (
    <nav className="bg-white shadow-lg border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo and Brand */}
          <div className="flex items-center">
            <Link to="/" className="flex items-center space-x-2">
              <Zap className="h-8 w-8 text-electric-500" />
              <span className="text-xl font-bold text-gray-900">ElectroMart</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link 
              to="/products" 
              className="text-gray-600 hover:text-primary-600 px-3 py-2 text-sm font-medium transition-colors"
            >
              Products
            </Link>
            
            {user && (
              <Link 
                to="/cart" 
                className="relative text-gray-600 hover:text-primary-600 p-2 transition-colors"
              >
                <ShoppingCart className="h-6 w-6" />
                {getTotalItems() > 0 && (
                  <span className="absolute -top-1 -right-1 bg-electric-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {getTotalItems()}
                  </span>
                )}
              </Link>
            )}

            {user ? (
              <div className="relative">
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center space-x-2 text-gray-600 hover:text-primary-600 px-3 py-2 text-sm font-medium transition-colors"
                >
                  <User className="h-5 w-5" />
                  <span>{user.firstName}</span>
                  {user.role === 'electrician' && (
                    <span className="ml-1 px-2 py-1 text-xs bg-electric-100 text-electric-800 rounded-full">
                      PRO
                    </span>
                  )}
                  {user.role === 'seller' && (
                    <span className="ml-1 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded-full">
                      SELLER
                    </span>
                  )}
                  {user.role === 'admin' && (
                    <span className="ml-1 px-2 py-1 text-xs bg-red-100 text-red-800 rounded-full">
                      ADMIN
                    </span>
                  )}
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50 border border-gray-200">
                    <Link
                      to="/dashboard"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setShowUserMenu(false)}
                    >
                      <User className="h-4 w-4 mr-2" />
                      Dashboard
                    </Link>
                    <Link
                      to="/orders"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setShowUserMenu(false)}
                    >
                      <Package className="h-4 w-4 mr-2" />
                      My Purchases
                    </Link>
                    <Link
                      to="/upload-home-plan"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setShowUserMenu(false)}
                    >
                      <Home className="h-4 w-4 mr-2" />
                      Upload Home Plan
                    </Link>
                    {/* NEW: Link to Draw Electrical Plan */}
                    <Link
                      to="/draw-electrical-plan"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      onClick={() => setShowUserMenu(false)}
                    >
                      <PencilRuler className="h-4 w-4 mr-2" />
                      Draw Electrical Plan
                    </Link>
                    {(user.role === 'seller' || user.role === 'admin') && (
                      <>
                        <Link
                          to="/seller/products" 
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <Boxes className="h-4 w-4 mr-2" />
                          My Products
                        </Link>
                        <Link
                          to="/seller/add-product"
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <PlusSquare className="h-4 w-4 mr-2" />
                          Add Product
                        </Link>
                        <Link
                          to="/seller/orders"
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <DollarSign className="h-4 w-4 mr-2" />
                          My Sales
                        </Link>
                      </>
                    )}
                    {user.role === 'admin' && (
                      <>
                        <div className="border-t border-gray-200 my-1"></div>
                        <Link
                          to="/admin/dashboard"
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <ShieldCheck className="h-4 w-4 mr-2" />
                          Admin Panel
                        </Link>
                        <Link
                          to="/admin/measurement-units"
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <Ruler className="h-4 w-4 mr-2" />
                          Measurement Units
                        </Link>
                        <Link 
                          to="/admin/brands"
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <Building2 className="h-4 w-4 mr-2" />
                          Brands
                        </Link>
                        <Link 
                          to="/admin/colors"
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <Palette className="h-4 w-4 mr-2" />
                          Colors
                        </Link>
                        <Link 
                          to="/admin/categories"
                          className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                          onClick={() => setShowUserMenu(false)}
                        >
                          <List className="h-4 w-4 mr-2" />
                          Categories
                        </Link>
                      </>
                    )}
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <LogOut className="h-4 w-4 mr-2" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center space-x-4">
                <Link 
                  to="/login" 
                  className="text-gray-600 hover:text-primary-600 px-3 py-2 text-sm font-medium transition-colors"
                >
                  Login
                </Link>
                <Link 
                  to="/register" 
                  className="bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-700 transition-colors"
                >
                  Register
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-gray-600 hover:text-primary-600 p-2"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 border-t border-gray-200">
              <Link 
                to="/products" 
                className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                onClick={() => setIsOpen(false)}
              >
                Products
              </Link>
              
              {user ? (
                <>
                  <Link 
                    to="/cart" 
                    className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                    onClick={() => setIsOpen(false)}
                  >
                    <ShoppingCart className="h-5 w-5 mr-2" />
                    Cart ({getTotalItems()})
                  </Link>
                  
                  <Link
                    to="/dashboard"
                    className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                    onClick={() => setIsOpen(false)}
                  >
                    <User className="h-5 w-5 mr-2" />
                    Dashboard
                  </Link>
                  
                  <Link
                    to="/orders"
                    className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                    onClick={() => setIsOpen(false)}
                  >
                    <Package className="h-5 w-5 mr-2" />
                    My Purchases
                  </Link>
                  <Link
                    to="/upload-home-plan"
                    className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                    onClick={() => setIsOpen(false)}
                  >
                    <Home className="h-5 w-5 mr-2" />
                    Upload Home Plan
                  </Link>
                  {/* NEW: Link to Draw Electrical Plan */}
                  <Link
                    to="/draw-electrical-plan"
                    className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                    onClick={() => setIsOpen(false)}
                  >
                    <PencilRuler className="h-5 w-5 mr-2" />
                    Draw Electrical Plan
                  </Link>
                  {(user.role === 'seller' || user.role === 'admin') && (
                    <>
                      <Link
                        to="/seller/products" 
                        className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                        onClick={() => setIsOpen(false)}
                      >
                        <Boxes className="h-5 w-5 mr-2" />
                        My Products
                      </Link>
                      <Link
                        to="/seller/add-product"
                        className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                        onClick={() => setIsOpen(false)}
                      >
                        <PlusSquare className="h-5 w-5 mr-2" />
                        Add Product
                      </Link>
                      <Link
                        to="/seller/orders"
                        className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                        onClick={() => setIsOpen(false)}
                      >
                        <DollarSign className="h-5 w-5 mr-2" />
                        My Sales
                      </Link>
                    </>
                  )}
                  {user.role === 'admin' && (
                    <>
                      <div className="border-t border-gray-200 my-1"></div>
                      <Link
                        to="/admin/dashboard"
                        className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                        onClick={() => setIsOpen(false)}
                      >
                        <ShieldCheck className="h-5 w-5 mr-2" />
                        Admin Panel
                      </Link>
                      <Link
                        to="/admin/measurement-units"
                        className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                        onClick={() => setIsOpen(false)}
                      >
                        <Ruler className="h-5 w-5 mr-2" />
                        Measurement Units
                      </Link>
                      <Link 
                        to="/admin/brands"
                        className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                        onClick={() => setIsOpen(false)}
                      >
                        <Building2 className="h-5 w-5 mr-2" />
                        Brands
                      </Link>
                      <Link 
                        to="/admin/colors"
                        className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                        onClick={() => setIsOpen(false)}
                      >
                        <Palette className="h-5 w-5 mr-2" />
                        Colors
                      </Link>
                      <Link 
                        to="/admin/categories"
                        className="flex items-center px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                        onClick={() => setIsOpen(false)}
                      >
                        <List className="h-5 w-5 mr-2" />
                        Categories
                      </Link>
                    </>
                  )}
                  <button
                    onClick={() => {
                      handleLogout();
                      setIsOpen(false);
                    }}
                    className="flex items-center w-full px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                  >
                    <LogOut className="h-5 w-5 mr-2" />
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link 
                    to="/login" 
                    className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-primary-600 hover:bg-gray-50 rounded-md"
                    onClick={() => setIsOpen(false)}
                  >
                    Login
                  </Link>
                  <Link 
                    to="/register" 
                    className="block px-3 py-2 text-base font-medium bg-primary-600 text-white hover:bg-primary-700 rounded-md"
                    onClick={() => setIsOpen(false)}
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;