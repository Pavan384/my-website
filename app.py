from flask import Flask, render_template, request, jsonify, redirect, url_for
import json
import os
from datetime import datetime

app = Flask(__name__)

# Data storage (in production, you'd use a proper database)
DATA_DIR = 'data'
ORDERS_FILE = os.path.join(DATA_DIR, 'orders.json')
CONTACTS_FILE = os.path.join(DATA_DIR, 'contacts.json')
MENU_FILE = os.path.join(DATA_DIR, 'menu.json')

# Create data directory if it doesn't exist
os.makedirs(DATA_DIR, exist_ok=True)

# Initialize menu data
MENU_DATA = {
    "ice_cream_beverages": [
        {"id": 1, "name": "Ice Cream", "price": 10, "description": "Fresh homemade ice cream", "category": "ice_cream"},
        {"id": 2, "name": "Lassi", "price": 25, "description": "Traditional yogurt drink", "category": "beverage"},
        {"id": 3, "name": "Badamshek", "price": 30, "description": "Rich almond flavored drink", "category": "beverage"}
    ],
    "traditional_sweets": [
        {"id": 4, "name": "Mithai", "price": 240, "description": "Assorted traditional sweets", "category": "sweet", "unit": "kg"},
        {"id": 5, "name": "Pedha", "price": 360, "description": "Classic milk-based sweet", "category": "sweet", "unit": "kg"}
    ]
}

def load_data(filename):
    """Load data from JSON file"""
    try:
        with open(filename, 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        return []

def save_data(filename, data):
    """Save data to JSON file"""
    with open(filename, 'w') as f:
        json.dump(data, f, indent=2)

def initialize_menu():
    """Initialize menu file if it doesn't exist"""
    if not os.path.exists(MENU_FILE):
        save_data(MENU_FILE, MENU_DATA)

# Initialize menu on startup
initialize_menu()

@app.route('/')
def home():
    """Home page"""
    return render_template('index.html')

@app.route('/api/menu')
def get_menu():
    """API endpoint to get menu items"""
    menu = load_data(MENU_FILE)
    if not menu:
        menu = MENU_DATA
        save_data(MENU_FILE, menu)
    return jsonify(menu)

@app.route('/api/contact', methods=['POST'])
def contact():
    """Handle contact form submissions"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['name', 'email', 'message']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        # Add timestamp
        contact_entry = {
            'id': datetime.now().isoformat(),
            'name': data['name'],
            'email': data['email'],
            'phone': data.get('phone', ''),
            'message': data['message'],
            'timestamp': datetime.now().isoformat(),
            'status': 'new'
        }
        
        # Load existing contacts and add new one
        contacts = load_data(CONTACTS_FILE)
        contacts.append(contact_entry)
        save_data(CONTACTS_FILE, contacts)
        
        return jsonify({'message': 'Thank you for contacting us! We will get back to you soon.'}), 200
        
    except Exception as e:
        return jsonify({'error': 'Something went wrong. Please try again.'}), 500

@app.route('/api/order', methods=['POST'])
def place_order():
    """Handle order submissions"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['customer_name', 'customer_phone', 'items']
        for field in required_fields:
            if not data.get(field):
                return jsonify({'error': f'{field} is required'}), 400
        
        if not data['items']:
            return jsonify({'error': 'At least one item is required'}), 400
        
        # Calculate total
        menu = load_data(MENU_FILE)
        if not menu:
            menu = MENU_DATA
        
        all_items = menu['ice_cream_beverages'] + menu['traditional_sweets']
        total_amount = 0
        
        for order_item in data['items']:
            menu_item = next((item for item in all_items if item['id'] == order_item['id']), None)
            if menu_item:
                total_amount += menu_item['price'] * order_item['quantity']
        
        # Create order
        order = {
            'id': datetime.now().isoformat(),
            'customer_name': data['customer_name'],
            'customer_phone': data['customer_phone'],
            'customer_email': data.get('customer_email', ''),
            'items': data['items'],
            'total_amount': total_amount,
            'timestamp': datetime.now().isoformat(),
            'status': 'pending',
            'notes': data.get('notes', '')
        }
        
        # Save order
        orders = load_data(ORDERS_FILE)
        orders.append(order)
        save_data(ORDERS_FILE, orders)
        
        return jsonify({
            'message': 'Order placed successfully!',
            'order_id': order['id'],
            'total_amount': total_amount
        }), 200
        
    except Exception as e:
        return jsonify({'error': 'Something went wrong. Please try again.'}), 500

@app.route('/admin')
def admin_dashboard():
    """Admin dashboard"""
    return render_template('admin.html')

@app.route('/api/admin/orders')
def get_orders():
    """Get all orders for admin"""
    orders = load_data(ORDERS_FILE)
    return jsonify(orders)

@app.route('/api/admin/contacts')
def get_contacts():
    """Get all contacts for admin"""
    contacts = load_data(CONTACTS_FILE)
    return jsonify(contacts)

@app.route('/api/admin/orders/<order_id>/status', methods=['PUT'])
def update_order_status(order_id):
    """Update order status"""
    try:
        data = request.get_json()
        new_status = data.get('status')
        
        if new_status not in ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled']:
            return jsonify({'error': 'Invalid status'}), 400
        
        orders = load_data(ORDERS_FILE)
        for order in orders:
            if order['id'] == order_id:
                order['status'] = new_status
                order['updated_at'] = datetime.now().isoformat()
                break
        else:
            return jsonify({'error': 'Order not found'}), 404
        
        save_data(ORDERS_FILE, orders)
        return jsonify({'message': 'Order status updated successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': 'Something went wrong'}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)