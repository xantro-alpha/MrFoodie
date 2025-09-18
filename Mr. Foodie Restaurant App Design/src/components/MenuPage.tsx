import React, { useState, useEffect } from 'react';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Search, Plus, Minus, Loader2 } from 'lucide-react';
import { api } from '../utils/api';

interface MenuPageProps {
  onAddToCart: (item: any) => void;
  cartItems: any[];
}

export function MenuPage({ onAddToCart, cartItems }: MenuPageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const categories = [
    { id: 'all', name: 'All Items', hindi: 'सभी व्यंजन' },
    { id: 'starters', name: 'Starters', hindi: 'स्टार्टर्स' },
    { id: 'south', name: 'South Indian', hindi: 'दक्षिण भारतीय' },
    { id: 'north', name: 'North Indian', hindi: 'उत्तर भारतीय' },
    { id: 'breads', name: 'Breads', hindi: 'रोटी' },
    { id: 'rice', name: 'Rice & Biryani', hindi: 'चावल' },
    { id: 'sweets', name: 'Sweets', hindi: 'मिठाई' },
    { id: 'beverages', name: 'Beverages', hindi: 'पेय' },
  ];

  // Fetch menu items from backend
  useEffect(() => {
    async function fetchMenuItems() {
      try {
        setLoading(true);
        setError(null);
        const response = await api.getMenuItems();
        if (response.success) {
          setMenuItems(response.data);
        } else {
          setError('Failed to fetch menu items');
        }
      } catch (err) {
        console.error('Error fetching menu:', err);
        setError('Unable to load menu. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    fetchMenuItems();
  }, []);

  const filteredItems = menuItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         item.hindi.includes(searchTerm);
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const getItemQuantity = (itemId: number) => {
    const cartItem = cartItems.find(item => item.id === itemId);
    return cartItem ? cartItem.quantity : 0;
  };

  const handleAddToCart = (item: any) => {
    onAddToCart({ ...item, quantity: 1 });
  };

  return (
    <div className="py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl text-[#222222] mb-4">Our Menu</h1>
          <div className="w-24 h-1 bg-gradient-to-r from-[#2E7D32] to-[#FF8C00] mx-auto rounded-full mb-4"></div>
          <p className="text-[#555555] max-w-2xl mx-auto">
            Authentic vegetarian Indian cuisine made with fresh ingredients and traditional recipes
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative max-w-md mx-auto mb-8">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[#555555] w-5 h-5" />
          <Input
            type="text"
            placeholder="Search dishes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-3 rounded-xl border-2 border-[#FFD54F]/30 focus:border-[#2E7D32] transition-colors"
          />
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {categories.map((category) => (
            <Button
              key={category.id}
              onClick={() => setSelectedCategory(category.id)}
              variant={selectedCategory === category.id ? "default" : "outline"}
              className={`rounded-xl px-4 py-2 transition-all duration-300 ${
                selectedCategory === category.id
                  ? 'bg-[#2E7D32] text-white hover:bg-[#1B5E20]'
                  : 'border-[#2E7D32] text-[#2E7D32] hover:bg-[#2E7D32] hover:text-white'
              }`}
            >
              {category.name}
              <span className="hidden sm:inline ml-1 text-xs opacity-75">
                ({category.hindi})
              </span>
            </Button>
          ))}
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-[#2E7D32]" />
            <span className="ml-2 text-[#555555]">Loading delicious menu...</span>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="text-center py-16">
            <div className="text-6xl mb-4">😔</div>
            <h3 className="text-xl text-[#222222] mb-2">Oops! Something went wrong</h3>
            <p className="text-[#555555] mb-4">{error}</p>
            <Button 
              onClick={() => window.location.reload()}
              className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white px-6 py-2 rounded-xl"
            >
              Try Again
            </Button>
          </div>
        )}

        {/* Menu Items Grid */}
        {!loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredItems.map((item) => {
            const quantity = getItemQuantity(item.id);
            return (
              <Card key={item.id} className="group hover:shadow-xl transition-all duration-300 hover:-translate-y-1 rounded-2xl overflow-hidden border-0 shadow-lg">
                <div className="relative">
                  <ImageWithFallback
                    src={item.image}
                    alt={item.name}
                    className="w-full h-48 object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute top-2 left-2">
                    <Badge className="bg-[#2E7D32] text-white hover:bg-[#2E7D32]">
                      🟢 Pure Veg
                    </Badge>
                  </div>
                </div>
                <CardContent className="p-4">
                  <h3 className="text-lg text-[#222222] mb-1">{item.name}</h3>
                  <p className="text-sm text-[#555555] mb-3">{item.hindi}</p>
                  <div className="flex justify-between items-center">
                    <span className="text-xl text-[#2E7D32]">₹{item.price}</span>
                    {quantity > 0 ? (
                      <div className="flex items-center space-x-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-8 h-8 p-0 rounded-full border-[#2E7D32] text-[#2E7D32] hover:bg-[#2E7D32] hover:text-white"
                          onClick={() => onAddToCart({ ...item, quantity: -1 })}
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                        <span className="text-lg text-[#2E7D32] min-w-[2ch] text-center">{quantity}</span>
                        <Button
                          size="sm"
                          className="w-8 h-8 p-0 rounded-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white"
                          onClick={() => handleAddToCart(item)}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <Button 
                        size="sm"
                        className="bg-gradient-to-r from-[#2E7D32] to-[#FF8C00] hover:from-[#1B5E20] hover:to-[#E07600] text-white rounded-xl px-4 py-2 transition-all duration-300"
                        onClick={() => handleAddToCart(item)}
                      >
                        Add to Cart
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
          </div>
        )}

        {!loading && !error && filteredItems.length === 0 && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🔍</div>
            <h3 className="text-xl text-[#222222] mb-2">No dishes found</h3>
            <p className="text-[#555555]">Try searching with different keywords or browse all categories</p>
          </div>
        )}
      </div>
    </div>
  );
}