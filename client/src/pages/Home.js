import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext'; // NEW: Import useAuth
import { 
  Zap, 
  Shield, 
  Truck, 
  Users, 
  Star,
  ArrowRight,
  CheckCircle
} from 'lucide-react';

const Home = () => {
  const { user } = useAuth();

  const features = [
    {
      icon: Shield,
      title: 'Professional Grade',
      description: 'High-quality electrical components from trusted manufacturers'
    },
    {
      icon: Truck,
      title: 'Fast Delivery',
      description: 'Quick shipping to get your projects completed on time'
    },
    {
      icon: Users,
      title: 'Expert Support',
      description: 'Get help from experienced electrical professionals'
    },
    {
      icon: Star,
      title: 'Pro Pricing',
      description: 'Special wholesale pricing for verified electricians'
    }
  ];

  const categories = [
    {
      name: 'Wiring & Cable',
      description: 'Complete selection of electrical wire and cable',
      image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=300&fit=crop&q=80'
    },
    {
      name: 'Circuit Protection',
      description: 'Breakers, fuses, and protection devices',
      image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=400&h=300&fit=crop&q=80'
    },
    {
      name: 'Lighting',
      description: 'LED fixtures and lighting solutions',
      image: 'https://images.unsplash.com/photo-1524484485831-a92ffc0de03f?w=400&h=300&fit=crop&q=80'
    },
    {
      name: 'Tools & Equipment',
      description: 'Professional electrical tools and testing equipment',
      image: 'https://images.unsplash.com/photo-1530124566582-a618bc2615dc?w=400&h=300&fit=crop&q=80'
    }
  ];

  return (
    <div className="bg-white">
      {/* Categories Section (Moved to Top) */}
      <div className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Shop by Category
            </h2>
            <p className="text-lg text-gray-600">
              Find exactly what you need from our comprehensive product catalog.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((category) => (
              <Link
                key={category.name}
                to={`/products?category=${encodeURIComponent(category.name)}`}
                className="group card overflow-hidden hover:shadow-lg transition-shadow duration-200"
              >
                <div className="aspect-w-16 aspect-h-9">
                  <img 
                    src={category.image} 
                    alt={category.name}
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2 group-hover:text-primary-600 transition-colors">
                    {category.name}
                  </h3>
                  <p className="text-gray-600 text-sm">{category.description}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Features Section (Moved to Second) */}
      <div className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Why Choose ElectroMart?
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              We're more than just a supplier - we're your partner in electrical excellence.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="text-center">
                  <div className="bg-primary-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                    <Icon className="h-8 w-8 text-primary-600" />
                  </div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{feature.title}</h3>
                  <p className="text-gray-600">{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Hero Section (Moved to Third) */}
      <div className="relative bg-gradient-to-r from-primary-600 to-electric-500 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="text-center">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6">
              Your Complete Electrical Supply Source
            </h1>
            <p className="text-xl sm:text-2xl mb-8 text-blue-100 max-w-3xl mx-auto">
              Professional-grade electrical components, tools, and supplies for contractors, 
              electricians, and DIY enthusiasts.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link 
                to="/products" 
                className="btn btn-primary px-8 py-4 text-lg inline-flex items-center justify-center"
              >
                Shop Products
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              {!user && (
                <Link 
                  to="/register" 
                  className="border-2 border-white text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-white hover:text-primary-600 transition-colors inline-flex items-center justify-center"
                >
                  Get Pro Pricing
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Professional Pricing CTA (Remains at the bottom) */}
      {!user && (
        <div className="bg-electric-500 text-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <Zap className="h-16 w-16 mx-auto mb-6" />
            <h2 className="text-3xl font-bold mb-4">
              Are You a Professional Electrician?
            </h2>
            <p className="text-xl mb-8 text-electric-100 max-w-2xl mx-auto">
              Get exclusive wholesale pricing, bulk order discounts, and priority support 
              when you register as a professional electrician.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 max-w-4xl mx-auto">
              <div className="flex items-center justify-center space-x-2">
                <CheckCircle className="h-5 w-5" />
                <span>Up to 30% off retail prices</span>
              </div>
              <div className="flex items-center justify-center space-x-2">
                <CheckCircle className="h-5 w-5" />
                <span>Bulk order discounts</span>
              </div>
              <div className="flex items-center justify-center space-x-2">
                <CheckCircle className="h-5 w-5" />
                <span>Priority customer support</span>
              </div>
            </div>
            
            <Link 
              to="/register"
              className="bg-white text-electric-600 px-8 py-4 rounded-lg font-semibold text-lg hover:bg-gray-100 transition-colors inline-flex items-center"
            >
              Register as Professional
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;