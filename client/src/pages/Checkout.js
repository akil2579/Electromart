import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { orderAPI } from '../utils/api';
import { useNavigate, Link } from 'react-router-dom';
import { CreditCard, MapPin, CheckCircle, QrCode, Truck } from 'lucide-react'; // Removed MapIcon, LocateFixed

// Removed Google Maps imports:
// import { GoogleMap, LoadScript, Marker, useGoogleMap, useLoadScript, StandaloneSearchBox } from '@react-google-maps/api';
// const libraries = ['places']; // Removed

const Checkout = () => {
  const { cartItems, getTotalPrice, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [shippingAddress, setShippingAddress] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('card'); // Default to card
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [orderPlaced, setOrderPlaced] = useState(false);

  // UPI specific states
  const [upiIdInput, setUpiIdInput] = useState('');
  const [upiPaymentStatus, setUpiPaymentStatus] = useState('idle'); // 'idle', 'pending', 'completed', 'failed'
  const [upiPaymentMessage, setUpiPaymentMessage] = useState('');

  // Removed Google Maps states and refs:
  // const { isLoaded, loadError } = useLoadScript({
  //   googleMapsApiKey: process.env.REACT_APP_GOOGLE_MAPS_API_KEY,
  //   libraries,
  // });
  // const [mapCenter, setMapCenter] = useState({ lat: 34.0522, lng: -118.2437 }); // Default to Los Angeles
  // const [deliveryCoordinates, setDeliveryCoordinates] = useState(null); // { lat, lng }
  // const [mapZoom, setMapZoom] = useState(10);
  // const mapRef = useRef(null);
  // const searchBoxRef = useRef(null);
  // const geocoderRef = useRef(null);

  // Removed Google Maps related useEffects and callbacks:
  // useEffect(() => {
  //   if (isLoaded && !geocoderRef.current) {
  //     geocoderRef.current = new window.google.maps.Geocoder();
  //   }
  // }, [isLoaded]);

  // useEffect(() => {
  //   if (isLoaded && shippingAddress.length > 10) {
  //     const delayDebounceFn = setTimeout(() => {
  //       geocodeAddress(shippingAddress);
  //     }, 1000);
  //     return () => clearTimeout(delayDebounceFn);
  //   }
  // }, [shippingAddress, isLoaded]);

  // const geocodeAddress = useCallback((address) => {
  //   if (!geocoderRef.current) return;
  //   geocoderRef.current.geocode({ address: address }, (results, status) => {
  //     if (status === 'OK' && results[0]) {
  //       const location = results[0].geometry.location;
  //       const newCoords = {
  //         lat: location.lat(),
  //         lng: location.lng(),
  //       };
  //       setDeliveryCoordinates(newCoords);
  //       setMapCenter(newCoords);
  //       setMapZoom(15);
  //     } else {
  //       console.error('Geocode was not successful for the following reason: ' + status);
  //       setDeliveryCoordinates(null);
  //     }
  //   });
  // }, [isLoaded]);

  // const onMapLoad = useCallback((map) => {
  //   mapRef.current = map;
  // }, []);

  // const onMarkerDragEnd = useCallback((e) => {
  //   const newLat = e.latLng.lat();
  //   const newLng = e.latLng.lng();
  //   setDeliveryCoordinates({ lat: newLat, lng: newLng });
  //   if (geocoderRef.current) {
  //     geocoderRef.current.geocode({ location: { lat: newLat, lng: newLng } }, (results, status) => {
  //       if (status === 'OK' && results[0]) {
  //         setShippingAddress(results[0].formatted_address);
  //       }
  //     });
  //   }
  // }, [isLoaded]);

  // const onPlacesChanged = useCallback(() => {
  //   if (searchBoxRef.current && searchBoxRef.current.getPlaces) {
  //     const places = searchBoxRef.current.getPlaces();
  //     if (places.length === 0) {
  //       return;
  //     }
  //     const place = places[0];
  //     const location = place.geometry.location;
  //     const newCoords = {
  //       lat: location.lat(),
  //       lng: location.lng(),
  //     };
  //     setDeliveryCoordinates(newCoords);
  //     setMapCenter(newCoords);
  //     setMapZoom(15);
  //     setShippingAddress(place.formatted_address);
  //   }
  // }, []);

  const handleUpiPayment = () => {
    if (!upiIdInput.trim()) {
      setUpiPaymentStatus('failed');
      setUpiPaymentMessage('Please enter your UPI ID.');
      return;
    }

    setUpiPaymentStatus('pending');
    setUpiPaymentMessage('Processing UPI payment...');
    setLoading(true);

    // Simulate UPI payment processing
    setTimeout(() => {
      const success = Math.random() > 0.1; // 90% chance of success for demo

      if (success) {
        setUpiPaymentStatus('completed');
        setUpiPaymentMessage('Payment successful! You can now place your order.');
      } else {
        setUpiPaymentStatus('failed');
        setUpiPaymentMessage('UPI payment failed. Please try again or choose another method.');
      }
      setLoading(false);
    }, 3000); // Simulate 3-second payment processing
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!shippingAddress || !billingAddress) {
      setError('Please provide both shipping and billing addresses.');
      setLoading(false);
      return;
    }

    // Removed the check for deliveryCoordinates as the map is removed
    // if (!deliveryCoordinates) {
    //   setError('Please locate your delivery address on the map.');
    //   setLoading(false);
    //   return;
    // }

    // Logic to prevent checkout if UPI payment is not completed
    if (paymentMethod === 'upi' && upiPaymentStatus !== 'completed') {
      setError('Please complete your UPI payment before placing the order.');
      setLoading(false);
      return;
    }

    try {
      const orderData = {
        shippingAddress,
        billingAddress,
        paymentMethod,
        notes,
        // Pass null for deliveryLatitude and deliveryLongitude since map is removed
        deliveryLatitude: null,
        deliveryLongitude: null,
        // Backend calculates totalAmount from cart items
      };
      await orderAPI.createOrder(orderData);
      clearCart(); // Clear cart after successful order
      setOrderPlaced(true);
    } catch (err) {
      console.error('Checkout error:', err);
      setError(err.response?.data?.message || err.message || 'Failed to place order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (orderPlaced) {
    return (
      <div className="container mx-auto p-8 text-center">
        <CheckCircle className="h-24 w-24 text-green-500 mx-auto mb-6" />
        <h2 className="text-3xl font-bold text-gray-800 mb-4">Order Placed Successfully!</h2>
        <p className="text-lg text-gray-600 mb-6">Thank you for your purchase. Your order is being processed.</p>
        <button onClick={() => navigate('/orders')} className="btn btn-primary mr-4">
          View My Orders
        </button>
        <button onClick={() => navigate('/products')} className="btn btn-secondary">
          Continue Shopping
        </button>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="container mx-auto p-8 text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Your cart is empty</h2>
        <p className="text-gray-600 mb-6">Please add items to your cart before checking out.</p>
        <Link to="/products" className="btn btn-primary">
          Start Shopping
        </Link>
      </div>
    );
  }

  // Removed `!deliveryCoordinates` from `isPlaceOrderDisabled`
  const isPlaceOrderDisabled = loading || (paymentMethod === 'upi' && upiPaymentStatus !== 'completed');

  return (
    <div className="container mx-auto p-8">
      <h2 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="card p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-6">Shipping & Billing Information</h3>
            
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4" role="alert">
                <strong className="font-bold">Error!</strong>
                <span className="block sm:inline"> {error}</span>
              </div>
            )}

            <div className="mb-6">
              <label htmlFor="shippingAddress" className="block text-sm font-medium text-gray-700 mb-1">
                Shipping Address
              </label>
              <textarea
                id="shippingAddress"
                className="input"
                rows="3"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                required
              ></textarea>
            </div>

            {/* Removed Google Map for Delivery Location section */}
            {/*
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3 flex items-center">
                <MapIcon className="h-5 w-5 mr-2 text-gray-500" /> Confirm Delivery Location
              </h3>
              <p className="text-sm text-gray-600 mb-2">
                Type your address above, then drag the marker on the map to pinpoint your exact delivery spot.
              </p>
              {!isLoaded && !loadError && (
                <div className="text-center py-4">Loading map...</div>
              )}
              {loadError && (
                <div className="text-center py-4 text-red-600">Error loading map: {loadError.message}</div>
              )}
              {isLoaded && (
                <div className="relative h-80 w-full rounded-md overflow-hidden border border-gray-300">
                  <GoogleMap
                    mapContainerStyle={{ width: '100%', height: '100%' }}
                    center={mapCenter}
                    zoom={mapZoom}
                    onLoad={onMapLoad}
                    options={{
                      streetViewControl: false,
                      mapTypeControl: false,
                      fullscreenControl: false,
                    }}
                  >
                    {deliveryCoordinates && (
                      <Marker
                        position={deliveryCoordinates}
                        draggable={true}
                        onDragEnd={onMarkerDragEnd}
                      />
                    )}
                    <StandaloneSearchBox
                      onLoad={ref => searchBoxRef.current = ref}
                      onPlacesChanged={onPlacesChanged}
                    >
                      <input
                        type="text"
                        placeholder="Search for a location on map"
                        className="absolute top-2 left-1/2 -translate-x-1/2 z-10 p-2 border border-gray-300 rounded-md shadow-md w-11/12 md:w-1/2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                    </StandaloneSearchBox>
                  </GoogleMap>
                  {deliveryCoordinates && (
                    <div className="absolute bottom-2 left-2 bg-white bg-opacity-80 p-2 rounded-md text-xs text-gray-700 z-10">
                      Lat: {deliveryCoordinates.lat.toFixed(6)}, Lng: {deliveryCoordinates.lng.toFixed(6)}
                    </div>
                  )}
                  {!deliveryCoordinates && (
                    <div className="absolute inset-0 flex items-center justify-center bg-gray-200 bg-opacity-75 text-gray-700 text-center p-4">
                      <LocateFixed className="h-8 w-8 mr-2" />
                      Please enter a shipping address or search on the map to set a delivery location.
                    </div>
                  )}
                </div>
              )}
            </div>
            */}

            <div className="mb-6">
              <label htmlFor="billingAddress" className="block text-sm font-medium text-gray-700 mb-1">
                Billing Address (usually same as shipping)
              </label>
              <textarea
                id="billingAddress"
                className="input"
                rows="3"
                value={billingAddress}
                onChange={(e) => setBillingAddress(e.target.value)}
                required
              ></textarea>
            </div>

            {/* Payment Method Section - Conditionally rendered */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">Payment Method</h3>
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center">
                  <input
                    type="radio"
                    className="form-radio text-primary-600"
                    name="paymentMethod"
                    value="card"
                    checked={paymentMethod === 'card'}
                    onChange={() => {
                      setPaymentMethod('card');
                      setUpiPaymentStatus('idle'); // Reset UPI status
                      setUpiPaymentMessage('');
                    }}
                  />
                  <span className="ml-2 text-gray-700">Credit Card</span>
                </label>
                <label className="inline-flex items-center">
                  <input
                    type="radio"
                    className="form-radio text-primary-600"
                    name="paymentMethod"
                    value="upi"
                    checked={paymentMethod === 'upi'}
                    onChange={() => {
                      setPaymentMethod('upi');
                      setUpiPaymentStatus('idle'); // Reset UPI status
                      setUpiPaymentMessage('');
                    }}
                  />
                  <span className="ml-2 text-gray-700">UPI ID / Scanner</span>
                </label>
                <label className="inline-flex items-center">
                  <input
                    type="radio"
                    className="form-radio text-primary-600"
                    name="paymentMethod"
                    value="cashOnDelivery"
                    checked={paymentMethod === 'cashOnDelivery'}
                    onChange={() => {
                      setPaymentMethod('cashOnDelivery');
                      setUpiPaymentStatus('idle'); // Reset UPI status
                      setUpiPaymentMessage('');
                    }}
                  />
                  <span className="ml-2 text-gray-700">Cash on Delivery</span>
                </label>
              </div>

              {/* UPI Payment Details */}
              {paymentMethod === 'upi' && (
                <div className="mt-4 p-4 border border-gray-200 rounded-md bg-gray-50">
                  <p className="text-sm text-gray-600 mb-3">
                    Enter your UPI ID or scan the QR code to complete the payment.
                  </p>
                  <div className="mb-3">
                    <label htmlFor="upiId" className="block text-sm font-medium text-gray-700 mb-1">Your UPI ID</label>
                    <input
                      type="text"
                      id="upiId"
                      className="input"
                      placeholder="e.g., yourname@bankname"
                      value={upiIdInput}
                      onChange={(e) => setUpiIdInput(e.target.value)}
                      disabled={upiPaymentStatus === 'pending' || upiPaymentStatus === 'completed'}
                    />
                  </div>
                  
                  <button
                    type="button"
                    onClick={handleUpiPayment}
                    className="btn btn-electric w-full flex items-center justify-center space-x-2"
                    disabled={loading || upiPaymentStatus === 'pending' || upiPaymentStatus === 'completed'}
                  >
                    {loading && upiPaymentStatus === 'pending' ? (
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    ) : (
                      <QrCode className="h-5 w-5" />
                    )}
                    <span>{upiPaymentStatus === 'pending' ? 'Processing...' : 'Pay with UPI'}</span>
                  </button>

                  {upiPaymentStatus !== 'idle' && (
                    <div className="mt-4 text-center">
                      {upiPaymentStatus === 'pending' && (
                        <img src="https://upload.wikimedia.org/wikipedia/commons/d/d0/QR_code_for_mobile_English_Wikipedia.svg" alt="UPI QR Code" className="mx-auto w-32 h-32 mb-2 border border-gray-200 rounded-md" />
                      )}
                      <p className={`font-semibold ${
                        upiPaymentStatus === 'completed' ? 'text-green-600' :
                        upiPaymentStatus === 'failed' ? 'text-red-600' : 'text-blue-600'
                      }`}>
                        {upiPaymentMessage}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mb-6">
              <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-1">
                Order Notes (Optional)
              </label>
              <textarea
                id="notes"
                className="input"
                rows="2"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              ></textarea>
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full flex items-center justify-center space-x-2"
              disabled={isPlaceOrderDisabled}
            >
              {loading ? (
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              ) : (
                paymentMethod === 'cashOnDelivery' ? <Truck className="h-5 w-5" /> : <CreditCard className="h-5 w-5" />
              )}
              <span>{loading ? 'Processing Order...' : `Place Order - $${getTotalPrice().toFixed(2)}`}</span>
            </button>
          </form>
        </div>

        <div className="lg:col-span-1">
          <div className="card p-6 sticky top-4">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Your Items</h3>
            {cartItems.map(item => (
              <div key={item.id} className="flex items-center mb-4 pb-4 border-b border-gray-100 last:border-b-0 last:pb-0">
                <div className="w-16 h-16 flex-shrink-0 bg-gray-100 rounded-md overflow-hidden mr-3">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">No Image</div>
                  )}
                </div>
                <div className="flex-grow">
                  <p className="font-medium text-gray-900">{item.name}</p>
                  <p className="text-sm text-gray-600">{item.quantity} x ${item.price.toFixed(2)}</p>
                </div>
                <span className="font-semibold text-gray-900">${(item.quantity * item.price).toFixed(2)}</span>
              </div>
            ))}
            <div className="border-t border-gray-200 pt-4 mt-4 flex justify-between items-center text-xl font-bold text-gray-900">
              <span>Order Total:</span>
              <span>${getTotalPrice().toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;