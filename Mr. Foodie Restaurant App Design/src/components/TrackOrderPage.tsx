import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Clock, CheckCircle, ChefHat, Truck, MapPin, Loader2, Search } from 'lucide-react';
import { api } from '../utils/api';

interface TrackOrderPageProps {
  onNavigate: (page: string) => void;
}

export function TrackOrderPage({ onNavigate }: TrackOrderPageProps) {
  const [orderData, setOrderData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderIdInput, setOrderIdInput] = useState('');

  // Try to get order ID from localStorage (from recent order)
  useEffect(() => {
    const storedOrderId = localStorage.getItem('currentOrderId');
    if (storedOrderId) {
      setOrderIdInput(storedOrderId);
      fetchOrder(storedOrderId);
    }
  }, []);

  const fetchOrder = async (orderId: string) => {
    if (!orderId.trim()) {
      setError('Please enter an Order ID');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const response = await api.getOrder(orderId);
      if (response.success) {
        setOrderData(response.data);
      } else {
        setError('Order not found. Please check your Order ID.');
      }
    } catch (err) {
      console.error('Error fetching order:', err);
      setError('Unable to fetch order details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleTrackOrder = () => {
    fetchOrder(orderIdInput);
  };

  // Calculate estimated delivery time
  const getEstimatedTime = (createdAt: string, status: string) => {
    const created = new Date(createdAt);
    const now = new Date();
    const elapsed = Math.floor((now.getTime() - created.getTime()) / 60000); // minutes
    
    let remaining = 35 - elapsed; // 35 minutes total estimated time
    if (remaining < 5) remaining = 5; // minimum 5 minutes
    
    if (status === 'delivered') return 'Delivered';
    if (status === 'out_for_delivery') return `${Math.max(remaining - 20, 5)} minutes`;
    return `${remaining} minutes`;
  };

  const getTrackingSteps = (currentStatus: string, createdAt: string) => {
    const statusOrder = ['confirmed', 'preparing', 'out_for_delivery', 'delivered'];
    const currentIndex = statusOrder.indexOf(currentStatus);
    
    return [
      {
        id: 'confirmed',
        title: 'Order Confirmed',
        hindi: 'ऑर्डर कन्फर्म',
        icon: CheckCircle,
        time: '2 mins ago',
        completed: currentIndex >= 0,
        active: currentIndex === 0,
        description: 'Your order has been received and confirmed'
      },
      {
        id: 'preparing',
        title: 'Being Prepared',
        hindi: 'तैयार हो रहा है',
        icon: ChefHat,
        time: currentIndex >= 1 ? 'In progress' : 'Pending',
        completed: currentIndex >= 1,
        active: currentIndex === 1,
        description: 'Our chef is preparing your delicious meal'
      },
      {
        id: 'out_for_delivery',
        title: 'Out for Delivery',
        hindi: 'डिलीवरी के लिए निकला',
        icon: Truck,
        time: currentIndex >= 2 ? 'On the way' : 'Pending',
        completed: currentIndex >= 2,
        active: currentIndex === 2,
        description: 'Your order is on the way to your location'
      },
      {
        id: 'delivered',
        title: 'Delivered',
        hindi: 'डिलीवर हो गया',
        icon: MapPin,
        time: currentIndex >= 3 ? 'Completed' : 'Pending',
        completed: currentIndex >= 3,
        active: currentIndex === 3,
        description: 'Order delivered successfully'
      }
    ];
  };

  return (
    <div className="py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl text-[#222222] mb-4">Track Your Order</h1>
          <div className="w-24 h-1 bg-gradient-to-r from-[#2E7D32] to-[#FF8C00] mx-auto rounded-full mb-4"></div>
          <p className="text-[#555555]">Follow your order's journey from kitchen to your doorstep</p>
        </div>

        {/* Order ID Input */}
        {!orderData && (
          <Card className="rounded-2xl shadow-lg border-0 mb-8 max-w-md mx-auto">
            <CardHeader>
              <CardTitle className="text-center text-[#222222]">Enter Order ID</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="orderId">Order ID</Label>
                <Input
                  id="orderId"
                  placeholder="e.g., MF1736894567"
                  value={orderIdInput}
                  onChange={(e) => setOrderIdInput(e.target.value)}
                  className="rounded-lg border-[#FFD54F]/30 focus:border-[#2E7D32]"
                />
              </div>
              <Button 
                onClick={handleTrackOrder}
                disabled={loading || !orderIdInput.trim()}
                className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white py-2 rounded-xl"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Searching...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Track Order
                  </>
                )}
              </Button>
              {error && (
                <p className="text-red-500 text-sm text-center">{error}</p>
              )}
            </CardContent>
          </Card>
        )}

        {orderData && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Order Details */}
            <div className="lg:col-span-1">
              <Card className="rounded-2xl shadow-lg border-0 mb-6">
                <CardHeader>
                  <CardTitle className="text-[#222222] flex items-center justify-between">
                    Order Details
                    <Badge className="bg-[#2E7D32] text-white hover:bg-[#2E7D32]">
                      #{orderData.id}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {orderData.items.map((item: any, index: number) => (
                    <div key={index} className="flex justify-between items-center py-2 border-b border-[#FFD54F]/20 last:border-b-0">
                      <div>
                        <p className="text-[#222222]">{item.name}</p>
                        <p className="text-sm text-[#555555]">{item.hindi}</p>
                      </div>
                      <span className="text-[#2E7D32]">x{item.quantity}</span>
                    </div>
                  ))}
                  <div className="pt-4 border-t border-[#FFD54F]/20">
                    <div className="flex justify-between items-center text-lg">
                      <span className="text-[#222222]">Total</span>
                      <span className="text-[#2E7D32]">₹{orderData.total}</span>
                    </div>
                  </div>
                  
                  {/* Customer Info */}
                  <div className="pt-4 border-t border-[#FFD54F]/20">
                    <h4 className="text-[#222222] mb-2">Delivery Address</h4>
                    <p className="text-sm text-[#555555]">{orderData.customerInfo.name}</p>
                    <p className="text-sm text-[#555555]">{orderData.customerInfo.mobile}</p>
                    <p className="text-sm text-[#555555]">
                      {orderData.customerInfo.address.street}, {orderData.customerInfo.address.city} - {orderData.customerInfo.address.pincode}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* ETA Card */}
              <Card className="rounded-2xl shadow-lg border-0 bg-gradient-to-br from-[#2E7D32] to-[#FF8C00] text-white">
                <CardContent className="p-6 text-center">
                  <Clock className="w-12 h-12 mx-auto mb-4 opacity-90" />
                  <h3 className="text-xl mb-2">Estimated Delivery</h3>
                  <p className="text-2xl font-semibold mb-2">{getEstimatedTime(orderData.createdAt, orderData.status)}</p>
                  <p className="text-sm opacity-90">Hot and fresh food on the way!</p>
                </CardContent>
              </Card>

              {/* Track Another Order */}
              <Card className="rounded-2xl shadow-lg border-0 mt-6">
                <CardContent className="p-6 text-center">
                  <Button 
                    onClick={() => {
                      setOrderData(null);
                      setOrderIdInput('');
                      setError(null);
                      localStorage.removeItem('currentOrderId');
                    }}
                    variant="outline"
                    className="w-full border-[#2E7D32] text-[#2E7D32] hover:bg-[#2E7D32] hover:text-white"
                  >
                    Track Another Order
                  </Button>
                </CardContent>
              </Card>
            </div>

            {/* Tracking Progress */}
            <div className="lg:col-span-2">
              <Card className="rounded-2xl shadow-lg border-0">
                <CardHeader>
                  <CardTitle className="text-[#222222]">Order Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {getTrackingSteps(orderData.status, orderData.createdAt).map((step, index) => {
                      const Icon = step.icon;
                      return (
                        <div key={step.id} className="flex items-start space-x-4">
                          <div className="flex flex-col items-center">
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
                              step.completed 
                                ? 'bg-[#2E7D32] text-white' 
                                : step.active 
                                  ? 'bg-[#FF8C00] text-white animate-pulse' 
                                  : 'bg-gray-200 text-gray-400'
                            }`}>
                              <Icon className="w-6 h-6" />
                            </div>
                            {index < 3 && (
                              <div className={`w-1 h-16 mt-2 rounded-full ${
                                step.completed ? 'bg-[#2E7D32]' : 'bg-gray-200'
                              }`} />
                            )}
                          </div>
                          <div className="flex-1 pb-8">
                            <div className="flex items-center justify-between mb-2">
                              <h3 className={`text-lg ${step.completed || step.active ? 'text-[#222222]' : 'text-gray-400'}`}>
                                {step.title}
                              </h3>
                              <span className={`text-sm ${step.completed || step.active ? 'text-[#555555]' : 'text-gray-400'}`}>
                                {step.time}
                              </span>
                            </div>
                            <p className={`text-sm mb-1 ${step.completed || step.active ? 'text-[#555555]' : 'text-gray-400'}`}>
                              {step.hindi}
                            </p>
                            <p className={`text-sm ${step.completed || step.active ? 'text-[#555555]' : 'text-gray-400'}`}>
                              {step.description}
                            </p>
                            {step.active && (
                              <div className="mt-3 p-3 bg-[#FF8C00]/10 rounded-lg border border-[#FF8C00]/20">
                                <p className="text-sm text-[#FF8C00] flex items-center">
                                  <ChefHat className="w-4 h-4 mr-2" />
                                  Your chef is currently preparing your order with love and care!
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Map Preview Card */}
              <Card className="rounded-2xl shadow-lg border-0 mt-6">
                <CardHeader>
                  <CardTitle className="text-[#222222] flex items-center">
                    <MapPin className="w-5 h-5 mr-2" />
                    Live Tracking
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="bg-gradient-to-br from-blue-50 to-green-50 rounded-xl p-8 text-center">
                    <div className="text-6xl mb-4">🗺️</div>
                    <h3 className="text-lg text-[#222222] mb-2">Track on Map</h3>
                    <p className="text-[#555555] mb-4">
                      Live location tracking will be available once your order is out for delivery
                    </p>
                    <div className="flex items-center justify-center space-x-2 text-sm text-[#2E7D32]">
                      <div className="w-2 h-2 bg-[#2E7D32] rounded-full animate-pulse"></div>
                      <span>Preparing at Mr. Foodie Kitchen</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}