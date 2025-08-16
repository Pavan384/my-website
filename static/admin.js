// Admin Dashboard JavaScript

let currentTab = 'orders';

// Show specific tab
function showTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[onclick="showTab('${tabName}')"]`).classList.add('active');
    
    // Update tab content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`${tabName}Tab`).classList.add('active');
    
    currentTab = tabName;
    
    // Load data for the current tab
    if (tabName === 'orders') {
        loadOrders();
    } else if (tabName === 'contacts') {
        loadContacts();
    }
}

// Load orders from backend
async function loadOrders() {
    try {
        const response = await fetch('/api/admin/orders');
        const orders = await response.json();
        renderOrders(orders);
    } catch (error) {
        console.error('Error loading orders:', error);
        showError('Error loading orders');
    }
}

// Load contacts from backend
async function loadContacts() {
    try {
        const response = await fetch('/api/admin/contacts');
        const contacts = await response.json();
        renderContacts(contacts);
    } catch (error) {
        console.error('Error loading contacts:', error);
        showError('Error loading contacts');
    }
}

// Render orders
function renderOrders(orders) {
    const container = document.getElementById('ordersContainer');
    
    if (orders.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-shopping-cart"></i>
                <h3>No orders yet</h3>
                <p>Orders will appear here when customers place them.</p>
            </div>
        `;
        return;
    }
    
    // Sort orders by timestamp (newest first)
    orders.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    const ordersHtml = orders.map(order => createOrderHtml(order)).join('');
    container.innerHTML = ordersHtml;
}

// Create order HTML
function createOrderHtml(order) {
    const date = new Date(order.timestamp).toLocaleString();
    const statusClass = `status-${order.status}`;
    
    return `
        <div class="order-card">
            <div class="order-header">
                <div class="order-info">
                    <h3>${order.customer_name}</h3>
                    <div class="order-meta">
                        <div>📞 ${order.customer_phone}</div>
                        ${order.customer_email ? `<div>📧 ${order.customer_email}</div>` : ''}
                        <div>🕒 ${date}</div>
                        ${order.notes ? `<div>📝 ${order.notes}</div>` : ''}
                    </div>
                </div>
                <div class="order-status ${statusClass}">
                    ${order.status}
                </div>
            </div>
            
            <div class="order-items">
                <h4>Items:</h4>
                ${order.items.map(item => `
                    <div class="order-item">
                        <span class="item-name">${item.name}</span>
                        <span class="item-details">₹${item.price}${item.unit ? `/${item.unit}` : ''} × ${item.quantity}</span>
                    </div>
                `).join('')}
            </div>
            
            <div class="order-total">
                Total: ₹${order.total_amount}
            </div>
            
            <div class="order-actions">
                ${getStatusButtons(order)}
            </div>
        </div>
    `;
}

// Get status buttons based on current status
function getStatusButtons(order) {
    const buttons = [];
    
    switch (order.status) {
        case 'pending':
            buttons.push(`<button class="status-btn btn-confirm" onclick="updateOrderStatus('${order.id}', 'confirmed')">Confirm</button>`);
            buttons.push(`<button class="status-btn btn-cancel" onclick="updateOrderStatus('${order.id}', 'cancelled')">Cancel</button>`);
            break;
        case 'confirmed':
            buttons.push(`<button class="status-btn btn-preparing" onclick="updateOrderStatus('${order.id}', 'preparing')">Start Preparing</button>`);
            buttons.push(`<button class="status-btn btn-cancel" onclick="updateOrderStatus('${order.id}', 'cancelled')">Cancel</button>`);
            break;
        case 'preparing':
            buttons.push(`<button class="status-btn btn-ready" onclick="updateOrderStatus('${order.id}', 'ready')">Mark Ready</button>`);
            break;
        case 'ready':
            buttons.push(`<button class="status-btn btn-complete" onclick="updateOrderStatus('${order.id}', 'completed')">Complete</button>`);
            break;
        case 'completed':
            buttons.push(`<span style="color: #10b981;">✅ Order Completed</span>`);
            break;
        case 'cancelled':
            buttons.push(`<span style="color: #ef4444;">❌ Order Cancelled</span>`);
            break;
    }
    
    return buttons.join('');
}

// Update order status
async function updateOrderStatus(orderId, newStatus) {
    try {
        const response = await fetch(`/api/admin/orders/${orderId}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ status: newStatus })
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showSuccess('Order status updated successfully');
            loadOrders(); // Refresh orders
        } else {
            showError(result.error || 'Error updating order status');
        }
    } catch (error) {
        console.error('Error updating order status:', error);
        showError('Error updating order status');
    }
}

// Render contacts
function renderContacts(contacts) {
    const container = document.getElementById('contactsContainer');
    
    if (contacts.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-envelope"></i>
                <h3>No messages yet</h3>
                <p>Customer messages will appear here.</p>
            </div>
        `;
        return;
    }
    
    // Sort contacts by timestamp (newest first)
    contacts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    const contactsHtml = contacts.map(contact => createContactHtml(contact)).join('');
    container.innerHTML = contactsHtml;
}

// Create contact HTML
function createContactHtml(contact) {
    const date = new Date(contact.timestamp).toLocaleString();
    
    return `
        <div class="contact-card">
            <div class="contact-header">
                <div class="contact-info">
                    <h3>${contact.name}</h3>
                    <div class="contact-meta">
                        <div>📧 ${contact.email}</div>
                        ${contact.phone ? `<div>📞 ${contact.phone}</div>` : ''}
                        <div>🕒 ${date}</div>
                    </div>
                </div>
                <div class="contact-status">
                    ${contact.status}
                </div>
            </div>
            
            <div class="contact-message">
                ${contact.message}
            </div>
        </div>
    `;
}

// Refresh functions
function refreshOrders() {
    loadOrders();
    showSuccess('Orders refreshed');
}

function refreshContacts() {
    loadContacts();
    showSuccess('Messages refreshed');
}

// Show success message
function showSuccess(message) {
    // You can implement a toast notification system here
    console.log('Success:', message);
}

// Show error message
function showError(message) {
    // You can implement a toast notification system here
    console.error('Error:', message);
}

// Initialize admin dashboard
document.addEventListener('DOMContentLoaded', function() {
    // Load initial data
    loadOrders();
    
    // Set up auto-refresh every 30 seconds
    setInterval(() => {
        if (currentTab === 'orders') {
            loadOrders();
        } else if (currentTab === 'contacts') {
            loadContacts();
        }
    }, 30000);
});