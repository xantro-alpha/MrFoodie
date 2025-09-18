import { Hono } from 'npm:hono'
import { cors } from 'npm:hono/cors'
import { logger } from 'npm:hono/logger'
import { createClient } from 'npm:@supabase/supabase-js'
import * as kv from './kv_store.tsx'

const app = new Hono()

// Middleware
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
}))

app.use('*', logger(console.log))

// Initialize Supabase client
const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
)

// Utility function to get user from auth token
async function getUser(request: Request) {
  const accessToken = request.headers.get('Authorization')?.split(' ')[1];
  if (!accessToken) return null;
  
  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  if (error || !user) return null;
  
  return user;
}

// Menu Items Routes
app.get('/make-server-b794f644/menu', async (c) => {
  try {
    const menuItems = await kv.getByPrefix('menu_item:');
    console.log('Retrieved menu items:', menuItems);
    
    // If no menu items exist, create default ones
    if (menuItems.length === 0) {
      console.log('No menu items found, creating default menu...');
      await createDefaultMenu();
      const newMenuItems = await kv.getByPrefix('menu_item:');
      return c.json({ success: true, data: newMenuItems });
    }
    
    return c.json({ success: true, data: menuItems });
  } catch (error) {
    console.error('Error fetching menu items:', error);
    return c.json({ success: false, error: 'Failed to fetch menu items' }, 500);
  }
});

app.post('/make-server-b794f644/menu', async (c) => {
  try {
    const body = await c.req.json();
    const { name, hindi, price, category, image, description } = body;
    
    if (!name || !price || !category) {
      return c.json({ success: false, error: 'Missing required fields' }, 400);
    }
    
    const menuItem = {
      id: Date.now(),
      name,
      hindi: hindi || '',
      price: Number(price),
      category,
      image: image || '',
      description: description || '',
      available: true,
      createdAt: new Date().toISOString()
    };
    
    await kv.set(`menu_item:${menuItem.id}`, menuItem);
    console.log('Created menu item:', menuItem);
    
    return c.json({ success: true, data: menuItem });
  } catch (error) {
    console.error('Error creating menu item:', error);
    return c.json({ success: false, error: 'Failed to create menu item' }, 500);
  }
});

// Orders Routes
app.post('/make-server-b794f644/orders', async (c) => {
  try {
    const body = await c.req.json();
    const { customerInfo, items, total, paymentMode } = body;
    
    if (!customerInfo || !items || !total) {
      return c.json({ success: false, error: 'Missing required order information' }, 400);
    }
    
    const orderId = `MF${Date.now()}`;
    const order = {
      id: orderId,
      customerInfo,
      items,
      total,
      paymentMode: paymentMode || 'cod',
      status: 'confirmed',
      estimatedDeliveryTime: 35, // minutes
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    await kv.set(`order:${orderId}`, order);
    console.log('Created order:', order);
    
    return c.json({ success: true, data: order });
  } catch (error) {
    console.error('Error creating order:', error);
    return c.json({ success: false, error: 'Failed to create order' }, 500);
  }
});

app.get('/make-server-b794f644/orders/:orderId', async (c) => {
  try {
    const orderId = c.req.param('orderId');
    const order = await kv.get(`order:${orderId}`);
    
    if (!order) {
      return c.json({ success: false, error: 'Order not found' }, 404);
    }
    
    return c.json({ success: true, data: order });
  } catch (error) {
    console.error('Error fetching order:', error);
    return c.json({ success: false, error: 'Failed to fetch order' }, 500);
  }
});

app.put('/make-server-b794f644/orders/:orderId/status', async (c) => {
  try {
    const orderId = c.req.param('orderId');
    const body = await c.req.json();
    const { status } = body;
    
    const validStatuses = ['confirmed', 'preparing', 'out_for_delivery', 'delivered'];
    if (!validStatuses.includes(status)) {
      return c.json({ success: false, error: 'Invalid order status' }, 400);
    }
    
    const order = await kv.get(`order:${orderId}`);
    if (!order) {
      return c.json({ success: false, error: 'Order not found' }, 404);
    }
    
    order.status = status;
    order.updatedAt = new Date().toISOString();
    
    await kv.set(`order:${orderId}`, order);
    console.log('Updated order status:', orderId, status);
    
    return c.json({ success: true, data: order });
  } catch (error) {
    console.error('Error updating order status:', error);
    return c.json({ success: false, error: 'Failed to update order status' }, 500);
  }
});

// Customer Routes
app.post('/make-server-b794f644/customers', async (c) => {
  try {
    const body = await c.req.json();
    const { name, mobile, addresses } = body;
    
    if (!name || !mobile) {
      return c.json({ success: false, error: 'Name and mobile are required' }, 400);
    }
    
    const customerId = `customer:${mobile}`;
    const customer = {
      id: customerId,
      name,
      mobile,
      addresses: addresses || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    await kv.set(customerId, customer);
    console.log('Created/updated customer:', customer);
    
    return c.json({ success: true, data: customer });
  } catch (error) {
    console.error('Error creating customer:', error);
    return c.json({ success: false, error: 'Failed to create customer' }, 500);
  }
});

app.get('/make-server-b794f644/customers/:mobile', async (c) => {
  try {
    const mobile = c.req.param('mobile');
    const customer = await kv.get(`customer:${mobile}`);
    
    if (!customer) {
      return c.json({ success: false, error: 'Customer not found' }, 404);
    }
    
    return c.json({ success: true, data: customer });
  } catch (error) {
    console.error('Error fetching customer:', error);
    return c.json({ success: false, error: 'Failed to fetch customer' }, 500);
  }
});

// Contact Form Routes
app.post('/make-server-b794f644/contact', async (c) => {
  try {
    const body = await c.req.json();
    const { name, mobile, message } = body;
    
    if (!name || !mobile || !message) {
      return c.json({ success: false, error: 'All fields are required' }, 400);
    }
    
    const contactId = `contact:${Date.now()}`;
    const contact = {
      id: contactId,
      name,
      mobile,
      message,
      status: 'new',
      createdAt: new Date().toISOString()
    };
    
    await kv.set(contactId, contact);
    console.log('Created contact form submission:', contact);
    
    return c.json({ success: true, message: 'Contact form submitted successfully' });
  } catch (error) {
    console.error('Error submitting contact form:', error);
    return c.json({ success: false, error: 'Failed to submit contact form' }, 500);
  }
});

// Analytics Routes
app.get('/make-server-b794f644/analytics/popular-items', async (c) => {
  try {
    const orders = await kv.getByPrefix('order:');
    const itemCounts: { [key: string]: number } = {};
    
    orders.forEach(order => {
      order.items.forEach((item: any) => {
        itemCounts[item.name] = (itemCounts[item.name] || 0) + item.quantity;
      });
    });
    
    const popularItems = Object.entries(itemCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([name, count]) => ({ name, orderCount: count }));
    
    return c.json({ success: true, data: popularItems });
  } catch (error) {
    console.error('Error fetching popular items:', error);
    return c.json({ success: false, error: 'Failed to fetch analytics' }, 500);
  }
});

// Health Check
app.get('/make-server-b794f644/health', async (c) => {
  return c.json({ 
    success: true, 
    message: 'Mr. Foodie API is running!',
    timestamp: new Date().toISOString() 
  });
});

// Create default menu items
async function createDefaultMenu() {
  const defaultItems = [
    // Starters
    { id: 1, name: 'Paneer Tikka', hindi: 'पनीर टिक्का', price: 220, category: 'starters', image: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=300&h=200&fit=crop' },
    { id: 2, name: 'Samosa', hindi: 'समोसा', price: 60, category: 'starters', image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=300&h=200&fit=crop' },
    { id: 3, name: 'Aloo Tikki', hindi: 'आलू टिक्की', price: 80, category: 'starters', image: 'https://images.unsplash.com/photo-1606491956689-2ea866880c84?w=300&h=200&fit=crop' },
    
    // South Indian
    { id: 4, name: 'Masala Dosa', hindi: 'मसाला डोसा', price: 180, category: 'south', image: 'https://images.unsplash.com/photo-1743615467204-8fdaa85ff2db?w=300&h=200&fit=crop' },
    { id: 5, name: 'Idli Sambhar', hindi: 'इडली सांभर', price: 120, category: 'south', image: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=300&h=200&fit=crop' },
    { id: 6, name: 'Uttapam', hindi: 'उत्तपम', price: 160, category: 'south', image: 'https://images.unsplash.com/photo-1630383249896-424e482df921?w=300&h=200&fit=crop' },
    
    // North Indian
    { id: 7, name: 'Paneer Butter Masala', hindi: 'पनीर बटर मसाला', price: 280, category: 'north', image: 'https://images.unsplash.com/photo-1708793873401-e8c6c153b76a?w=300&h=200&fit=crop' },
    { id: 8, name: 'Dal Makhani', hindi: 'दाल मखनी', price: 240, category: 'north', image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=300&h=200&fit=crop' },
    { id: 9, name: 'Chole Bhature', hindi: 'छोले भटूरे', price: 220, category: 'north', image: 'https://images.unsplash.com/photo-1676138937651-b6f7751b2a91?w=300&h=200&fit=crop' },
    
    // Breads
    { id: 10, name: 'Butter Naan', hindi: 'बटर नान', price: 60, category: 'breads', image: 'https://images.unsplash.com/photo-1628700715463-9bf9a71c691a?w=300&h=200&fit=crop' },
    { id: 11, name: 'Garlic Naan', hindi: 'लहसुन नान', price: 80, category: 'breads', image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?w=300&h=200&fit=crop' },
    { id: 12, name: 'Tandoori Roti', hindi: 'तंदूरी रोटी', price: 40, category: 'breads', image: 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=300&h=200&fit=crop' },
    
    // Rice & Biryani
    { id: 13, name: 'Veg Biryani', hindi: 'वेज बिरयानी', price: 320, category: 'rice', image: 'https://images.unsplash.com/photo-1563379091339-03246963d396?w=300&h=200&fit=crop' },
    { id: 14, name: 'Jeera Rice', hindi: 'जीरा चावल', price: 160, category: 'rice', image: 'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=300&h=200&fit=crop' },
    { id: 15, name: 'Paneer Pulao', hindi: 'पनीर पुलाव', price: 280, category: 'rice', image: 'https://images.unsplash.com/photo-1602926345374-4b5ab1734b1a?w=300&h=200&fit=crop' },
    
    // Sweets
    { id: 16, name: 'Gulab Jamun', hindi: 'गुलाब जामुन', price: 120, category: 'sweets', image: 'https://images.unsplash.com/photo-1617013451942-441bbba35a5e?w=300&h=200&fit=crop' },
    { id: 17, name: 'Rasgulla', hindi: 'रसगुल्ला', price: 100, category: 'sweets', image: 'https://images.unsplash.com/photo-1571115764595-644a1f56a55c?w=300&h=200&fit=crop' },
    { id: 18, name: 'Kheer', hindi: 'खीर', price: 140, category: 'sweets', image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=300&h=200&fit=crop' },
    
    // Beverages
    { id: 19, name: 'Masala Chai', hindi: 'मसाला चाय', price: 40, category: 'beverages', image: 'https://images.unsplash.com/photo-1571934661159-65651ba2cccd?w=300&h=200&fit=crop' },
    { id: 20, name: 'Lassi', hindi: 'लस्सी', price: 80, category: 'beverages', image: 'https://images.unsplash.com/photo-1570197788417-0e82375c9371?w=300&h=200&fit=crop' },
    { id: 21, name: 'Fresh Lime Water', hindi: 'नींबू पानी', price: 60, category: 'beverages', image: 'https://images.unsplash.com/photo-1594631661960-869a83c8ea1c?w=300&h=200&fit=crop' },
  ];

  for (const item of defaultItems) {
    const menuItem = {
      ...item,
      available: true,
      description: `Authentic vegetarian ${item.name} prepared with traditional spices and fresh ingredients`,
      createdAt: new Date().toISOString()
    };
    await kv.set(`menu_item:${item.id}`, menuItem);
  }
  
  console.log('Default menu items created successfully');
}

// Error handling
app.onError((err, c) => {
  console.error('Server error:', err);
  return c.json({ success: false, error: 'Internal server error' }, 500);
});

// 404 handler
app.notFound((c) => {
  return c.json({ success: false, error: 'Route not found' }, 404);
});

Deno.serve(app.fetch)