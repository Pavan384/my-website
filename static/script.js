// Global variables
let cart = [];
let menuData = {};

alert("Welcome to Shree Charbhuja icecream");

// Mobile Menu Toggle
function toggleMobileMenu() {
    const mobileMenu = document.getElementById('mobileMenu');
    const menuBtn = document.querySelector('.mobile-menu-btn i');
    
    if (mobileMenu.style.display === 'block') {
        mobileMenu.style.display = 'none';
        menuBtn.className = 'fas fa-bars';
    } else {
        mobileMenu.style.display = 'block';
        menuBtn.className = 'fas fa-times';
    }
}

// Load menu from backend
async function loadMenu() {
    try {
        const response = await fetch('/api/menu');
        menuData = await response.json();
        renderMenu();
    } catch (error) {
        console.error('Error loading menu:', error);
        showMessage('Error loading menu', 'error');
    }
}

// Render menu items
function renderMenu() {
    const menuContainer = document.getElementById('menuContainer');
    
    const iceCreamHtml = `
        <div class="menu-category">
            <h3 class="category-title">Ice Cream & Beverages</h3>
            <div class="menu-grid">
                ${menuData.ice_cream_beverages.map(item => createMenuItemHtml(item)).join('')}
            </div>
        </div>
    `;
    
    const sweetsHtml = `
        <div class="menu-category">
            <h3 class="category-title">Traditional Sweets</h3>
            <div class="menu-grid">
                ${menuData.traditional_sweets.map(item => createMenuItemHtml(item)).join('')}
            </div>
        </div>
    `;
    
    menuContainer.innerHTML = iceCreamHtml + sweetsHtml;
}

// Create menu item HTML
function createMenuItemHtml(item) {
    const unit = item.unit ? `/${item.unit}` : '';
    const cartItem = cart.find(cartItem => cartItem.id === item.id);
    const quantity = cartItem ? cartItem.quantity : 0;
    
    return `
        <div class="menu-item" data-aos="fade-up">
            <div class="menu-item-header">
                <div class="menu-icon">
                    <i class="fas ${getIconForCategory(item.category)}"></i>
                </div>
                <span class="price">₹${item.price}${unit}</span>
            </div>
            <h4>${item.name}</h4>
            <p>${item.description}</p>
            ${quantity > 0 ? `
                <div class="quantity-controls">
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, ${quantity - 1})">-</button>
                    <span class="quantity-display">${quantity}</span>
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, ${quantity + 1})">+</button>
                </div>
            ` : `
                <button class="add-to-cart-btn" onclick="addToCart(${item.id})">
                    <i class="fas fa-plus"></i> Add to Cart
                </button>
            `}
        </div>
    `;
}

// Get icon for category
function getIconForCategory(category) {
    const icons = {
        'ice_cream': 'fa-ice-cream',
        'beverage': 'fa-glass-whiskey',
        'sweet': 'fa-cookie-bite'
    };
    return icons[category] || 'fa-utensils';
}

// Add item to cart
function addToCart(itemId) {
    const item = findMenuItem(itemId);
    if (!item) return;
    
    const existingItem = cart.find(cartItem => cartItem.id === itemId);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: itemId,
            name: item.name,
            price: item.price,
            quantity: 1,
            unit: item.unit || ''
        });
    }
    
    updateCartDisplay();
    renderMenu(); // Re-render to update buttons
    showMessage(`${item.name} added to cart!`, 'success');
}

// Update quantity
function updateQuantity(itemId, newQuantity) {
    if (newQuantity <= 0) {
        removeFromCart(itemId);
        return;
    }
    
    const cartItem = cart.find(item => item.id === itemId);
    if (cartItem) {
        cartItem.quantity = newQuantity;
        updateCartDisplay();
        renderMenu(); // Re-render to update buttons
    }
}

// Remove from cart
function removeFromCart(itemId) {
    cart = cart.filter(item => item.id !== itemId);
    updateCartDisplay();
    renderMenu(); // Re-render to update buttons
}

// Find menu item by ID
function findMenuItem(itemId) {
    const allItems = [...menuData.ice_cream_beverages, ...menuData.traditional_sweets];
    return allItems.find(item => item.id === itemId);
}

// Update cart display
function updateCartDisplay() {
    const cartItemsContainer = document.getElementById('cartItems');
    const cartTotalElement = document.getElementById('cartTotal');
    
    if (cart.length === 0) {
        cartItemsContainer.innerHTML = '<p class="empty-cart">Your cart is empty. Add items from the menu above.</p>';
        cartTotalElement.textContent = '0';
        return;
    }
    
    const cartHtml = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">₹${item.price}${item.unit ? `/${item.unit}` : ''}</div>
            </div>
            <span class="cart-item-quantity">×${item.quantity}</span>
            <button class="remove-item-btn" onclick="removeFromCart(${item.id})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `).join('');
    
    cartItemsContainer.innerHTML = cartHtml;
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotalElement.textContent = total;
}

// Handle order form submission
async function handleOrderSubmission(event) {
    event.preventDefault();
    
    if (cart.length === 0) {
        showMessage('Please add items to your cart before placing an order', 'error');
        return;
    }
    
    const formData = new FormData(event.target);
    const orderData = {
        customer_name: formData.get('customerName'),
        customer_phone: formData.get('customerPhone'),
        customer_email: formData.get('customerEmail'),
        notes: formData.get('orderNotes'),
        items: cart
    };
    
    try {
        const response = await fetch('/api/order', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showMessage(`Order placed successfully! Total: ₹${result.total_amount}`, 'success');
            cart = [];
            updateCartDisplay();
            renderMenu();
            event.target.reset();
        } else {
            showMessage(result.error || 'Error placing order', 'error');
        }
    } catch (error) {
        console.error('Error placing order:', error);
        showMessage('Error placing order. Please try again.', 'error');
    }
}

// Handle contact form submission
async function handleContactSubmission(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const contactData = {
        name: formData.get('name'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        message: formData.get('message')
    };
    
    try {
        const response = await fetch('/api/contact', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(contactData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
            showMessage(result.message, 'success');
            event.target.reset();
        } else {
            showMessage(result.error || 'Error sending message', 'error');
        }
    } catch (error) {
        console.error('Error sending message:', error);
        showMessage('Error sending message. Please try again.', 'error');
    }
}

// Show message to user
function showMessage(message, type = 'success') {
    const messageContainer = document.getElementById('messageContainer');
    const messageElement = document.createElement('div');
    messageElement.className = `message ${type}`;
    messageElement.textContent = message;
    
    messageContainer.appendChild(messageElement);
    
    // Remove message after 5 seconds
    setTimeout(() => {
        messageElement.remove();
    }, 5000);
}

// Smooth scrolling for navigation links
function setupSmoothScrolling() {
    const navLinks = document.querySelectorAll('a[href^="#"]');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            const targetId = this.getAttribute('href');
            const targetSection = document.querySelector(targetId);
            
            if (targetSection) {
                const headerHeight = document.querySelector('.header').offsetHeight;
                const targetPosition = targetSection.offsetTop - headerHeight;
                
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });
}

// Header background on scroll
function setupHeaderScroll() {
    window.addEventListener('scroll', function() {
        const header = document.querySelector('.header');
        if (window.scrollY > 100) {
            header.style.background = 'rgba(15, 23, 42, 0.95)';
        } else {
            header.style.background = 'rgba(30, 41, 59, 0.9)';
        }
    });
}

// Setup animations
function setupAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };
    
    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, observerOptions);
    
    const animatedElements = document.querySelectorAll('[data-aos]');
    animatedElements.forEach(el => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(30px)';
        el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
        observer.observe(el);
    });
}

// Close mobile menu when clicking outside
function setupMobileMenuClose() {
    document.addEventListener('click', function(e) {
        const mobileMenu = document.getElementById('mobileMenu');
        const menuBtn = document.querySelector('.mobile-menu-btn');
        
        if (!menuBtn.contains(e.target) && !mobileMenu.contains(e.target)) {
            mobileMenu.style.display = 'none';
            document.querySelector('.mobile-menu-btn i').className = 'fas fa-bars';
        }
    });
}

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Load menu data
    loadMenu();
    
    // Setup event listeners
    const orderForm = document.getElementById('orderForm');
    if (orderForm) {
        orderForm.addEventListener('submit', handleOrderSubmission);
    }
    
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', handleContactSubmission);
    }
    
    // Setup other functionality
    setupSmoothScrolling();
    setupHeaderScroll();
    setupAnimations();
    setupMobileMenuClose();
    
    // Add loading animation
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.5s ease';
    
    window.addEventListener('load', function() {
        document.body.style.opacity = '1';
    });
});