/* ============================================================================
   JB Hi-Fi E-Commerce - Week 12 Complete Script
   Author: Serili | Student ID: 243190725 | Class: IT1 | Company: JBH
   Integrates: Week 9 CRUD + Week 11 Shopping Cart + Week 12 Multimedia & 7 Pages
   ============================================================================ */

// ==============================================
// localStorage Keys & Constants
// ==============================================
const PRODUCTS_KEY = 'jbHiFiProducts';
const CART_KEY = 'jbHiFiCart';
const SAVED_KEY = 'jbHiFiSavedLater';
const FEEDBACK_KEY = 'jbHiFiFeedback';
const SUPPORT_KEY = 'jbHiFiSupportMessages';
const CUSTOMERS_KEY = 'jbHiFiCustomers';
const LOGIN_COOKIE = 'jbHiFiAdminLoggedIn';
const VALID_USERNAME = 'admin';
const VALID_PASSWORD = 'Serili123!';
const COUPON_CODES = { 'SAVE10': 0.1, 'WELCOME20': 0.2, 'JBH5': 0.05 };
let currentSlide = 0;
let selectedRating = 0;

// ==============================================
// Auth - Cookie-based Login
// ==============================================
function isLoggedIn() {
    return document.cookie.split(';').some(c => c.trim().startsWith(LOGIN_COOKIE + '=true'));
}
function setLoginCookie() {
    const exp = new Date(); exp.setTime(exp.getTime() + 24*60*60*1000);
    document.cookie = LOGIN_COOKIE + '=true;expires=' + exp.toUTCString() + ';path=/';
}
function clearLoginCookie() {
    document.cookie = LOGIN_COOKIE + '=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/';
}

// ==============================================
// Product Functions
// ==============================================
function loadProducts() {
    const stored = localStorage.getItem(PRODUCTS_KEY);
    if (stored) return JSON.parse(stored);
    return [];
}
function saveProducts(products) {
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
}
function initProducts() {
    if (!localStorage.getItem(PRODUCTS_KEY)) {
        var grid = document.getElementById('product-grid');
        if (grid) grid.innerHTML = '<p class="empty-cart" style="grid-column:1/-1;">Loading products...</p>';
        fetch('products.json')
            .then(function(r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
            .then(function(data) { saveProducts(data); renderProductGrid(); })
            .catch(function(e) {
                console.error('Failed to load products.json. Make sure you are using a local server (e.g. python -m http.server 8080). Error: ' + e.message);
                var grid2 = document.getElementById('product-grid');
                if (grid2) grid2.innerHTML = '<p class="empty-cart" style="grid-column:1/-1;color:red;">Failed to load products. Please use a local server: python -m http.server 8080</p>';
            });
    } else {
        renderProductGrid();
    }
}

// ==============================================
// Render Product Grid (for products.html)
// ==============================================
function renderProductGrid(filterCategory) {
    const grid = document.getElementById('product-grid');
    if (!grid) return;
    const products = loadProducts();
    const filtered = filterCategory ? products.filter(p => p.category === filterCategory) : products;
    const cart = loadCart();
    grid.innerHTML = '';
    if (filtered.length === 0) {
        grid.innerHTML = '<p class="empty-cart" style="grid-column:1/-1;">No products found.</p>';
        return;
    }
    filtered.forEach(p => {
        const ci = cart.find(i => i.id === p.id);
        const qty = ci ? ci.quantity : 0;
        const atLimit = qty >= p.stock;
        const card = document.createElement('div');
        card.className = 'product-card';
        card.innerHTML = `
            <img src="${p.image}" alt="${p.name}" class="product-image" onclick="openModal(${p.id}); event.stopPropagation();"
                 onerror="this.src='images/placeholder.jpg'">
            <div class="product-info">
                <h3 class="product-name">${p.name}</h3>
                <p class="product-category">${p.category}</p>
                <p class="product-price">$${p.price.toFixed(2)}</p>
                <p class="product-stock ${p.stock < 5 ? 'low' : 'normal'}">Stock: ${p.stock} | In Cart: ${qty}</p>
                <p class="product-description">${p.description}</p>
                ${isLoggedIn() ? `
                <div style="display:flex;gap:0.5rem;margin-bottom:0.5rem;">
                    <button class="btn btn-secondary btn-sm" onclick="event.stopPropagation();openEditModal(${p.id})">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="event.stopPropagation();deleteProduct(${p.id})">Delete</button>
                </div>` : ''}
                <button class="btn btn-primary add-to-cart-btn" onclick="event.stopPropagation();addToCart(${p.id})"
                    ${atLimit || p.stock <= 0 ? 'disabled' : ''}>
                    ${p.stock <= 0 ? 'Out of Stock' : atLimit ? 'Max Reached' : 'Add to Cart'}
                </button>
            </div>`;
        card.addEventListener('click', () => openModal(p.id));
        grid.appendChild(card);
    });
}

// ==============================================
// Render Featured Products (for home.html)
// ==============================================
function renderFeaturedProducts() {
    const grid = document.getElementById('featured-products');
    if (!grid) return;
    const products = loadProducts();
    const featured = products.slice(0, 4);
    grid.innerHTML = featured.map(p => `
        <div class="product-card" onclick="window.location.href='products.html'">
            <img src="${p.image}" alt="${p.name}" class="product-image" onerror="this.src='images/placeholder.jpg'">
            <div class="product-info">
                <h3 class="product-name">${p.name}</h3>
                <p class="product-price">$${p.price.toFixed(2)}</p>
            </div>
        </div>`).join('');
}

// ==============================================
// Cart Functions
// ==============================================
function loadCart() {
    const stored = localStorage.getItem(CART_KEY);
    return stored ? JSON.parse(stored) : [];
}
function saveCart(cart) { localStorage.setItem(CART_KEY, JSON.stringify(cart)); }
function loadSaved() {
    const stored = localStorage.getItem(SAVED_KEY);
    return stored ? JSON.parse(stored) : [];
}
function saveSaved(saved) { localStorage.setItem(SAVED_KEY, JSON.stringify(saved)); }

function addToCart(productId) {
    const products = loadProducts();
    const product = products.find(p => p.id === productId);
    if (!product) { showToast('Product not found!'); return; }
    if (product.stock <= 0) { showToast('Out of stock!'); return; }
    const cart = loadCart();
    const item = cart.find(i => i.id === productId);
    if (item) {
        if (item.quantity >= product.stock) { showToast('Max stock reached!'); return; }
        item.quantity++;
    } else {
        cart.push({ id: product.id, name: product.name, price: product.price, quantity: 1, image: product.image, stock: product.stock });
    }
    saveCart(cart);
    updateCartCount();
    renderCart();
    renderProductGrid();
    renderFeaturedProducts();
    showToast('Added to cart!');
}

function updateQuantity(productId, change) {
    const cart = loadCart();
    const products = loadProducts();
    const item = cart.find(i => i.id === productId);
    const product = products.find(p => p.id === productId);
    if (!item) return;
    if (change > 0 && product && item.quantity >= product.stock) { showToast('Max stock reached!'); return; }
    item.quantity += change;
    if (item.quantity <= 0) { cart.splice(cart.indexOf(item), 1); }
    saveCart(cart);
    updateCartCount();
    renderCart();
    renderProductGrid();
    calculateTotals();
}

function removeFromCart(productId) {
    if (!confirm('Remove this item?')) return;
    let cart = loadCart();
    cart = cart.filter(i => i.id !== productId);
    saveCart(cart);
    updateCartCount();
    renderCart();
    renderProductGrid();
    calculateTotals();
}

function clearCart() {
    if (!confirm('Clear all items from cart?')) return;
    localStorage.removeItem(CART_KEY);
    updateCartCount();
    renderCart();
    renderProductGrid();
    calculateTotals();
}

function saveForLater(productId) {
    const cart = loadCart();
    const itemIdx = cart.findIndex(i => i.id === productId);
    if (itemIdx === -1) return;
    const item = cart.splice(itemIdx, 1)[0];
    saveCart(cart);
    const saved = loadSaved();
    if (!saved.find(s => s.id === productId)) saved.push(item);
    saveSaved(saved);
    updateCartCount();
    renderCart();
    renderSaved();
    showToast('Saved for later!');
}

function moveToCart(productId) {
    const saved = loadSaved();
    const itemIdx = saved.findIndex(s => s.id === productId);
    if (itemIdx === -1) return;
    const item = saved.splice(itemIdx, 1)[0];
    saveSaved(saved);
    addToCart(item.id);
    renderSaved();
}

function renderCart() {
    const container = document.getElementById('cart-items');
    if (!container) return;
    const cart = loadCart();
    if (cart.length === 0) {
        container.innerHTML = '<p class="empty-cart">Your cart is empty!</p>';
    } else {
        container.innerHTML = cart.map(item => {
            const lt = (item.price * item.quantity).toFixed(2);
            return `<div class="cart-item">
                <img src="${item.image}" alt="${item.name}" onerror="this.src='images/placeholder.jpg'">
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <span class="item-price">$${item.price.toFixed(2)} ea</span>
                    <span class="item-subtotal"> = $${lt}</span>
                </div>
                <div class="quantity-controls">
                    <button onclick="updateQuantity(${item.id}, -1)">-</button>
                    <span>${item.quantity}</span>
                    <button onclick="updateQuantity(${item.id}, 1)">+</button>
                </div>
                <button class="btn btn-sm btn-warning save-later-btn" onclick="saveForLater(${item.id})">Save</button>
                <button class="remove-item-btn" onclick="removeFromCart(${item.id})">Remove</button>
            </div>`;
        }).join('');
    }
    calculateTotals();
}

function renderSaved() {
    const container = document.getElementById('saved-later');
    if (!container) return;
    const saved = loadSaved();
    if (saved.length === 0) {
        container.innerHTML = '<p style="color:#999;font-size:0.9rem;">No saved items.</p>';
        return;
    }
    container.innerHTML = '<h3 style="margin-bottom:0.8rem;">Saved for Later</h3>' + saved.map(item => `
        <div class="cart-item">
            <img src="${item.image}" alt="${item.name}" style="width:50px;height:50px;" onerror="this.src='images/placeholder.jpg'">
            <div class="cart-item-details"><h4>${item.name}</h4><span class="item-price">$${item.price.toFixed(2)}</span></div>
            <button class="btn btn-sm btn-primary" onclick="moveToCart(${item.id})">Move to Cart</button>
        </div>`).join('');
}

function updateCartCount() {
    const badge = document.getElementById('cart-count');
    if (!badge) return;
    const cart = loadCart();
    badge.textContent = cart.reduce((s, i) => s + i.quantity, 0);
}

function calculateTotals() {
    const subtotalEl = document.getElementById('subtotal');
    const gstEl = document.getElementById('gst');
    const totalEl = document.getElementById('total');
    const shippingEl = document.getElementById('shipping');
    const couponEl = document.getElementById('coupon');
    if (!subtotalEl && !totalEl) return;
    const cart = loadCart();
    let subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    let shipping = 0;
    let couponDiscount = 0;
    if (shippingEl) {
        const sel = document.getElementById('shipping-select');
        shipping = sel ? parseFloat(sel.value) || 0 : 0;
    }
    if (couponEl) {
        const code = document.getElementById('coupon-code');
        if (code && code.value && COUPON_CODES[code.value.toUpperCase()]) {
            couponDiscount = subtotal * COUPON_CODES[code.value.toUpperCase()];
        }
    }
    const gst = subtotal * 0.10;
    const total = subtotal + gst + shipping - couponDiscount;
    if (subtotalEl) subtotalEl.textContent = '$' + subtotal.toFixed(2);
    if (gstEl) gstEl.textContent = '$' + gst.toFixed(2);
    if (shippingEl) shippingEl.textContent = '$' + shipping.toFixed(2);
    if (couponEl) couponEl.textContent = '-$' + couponDiscount.toFixed(2);
    if (totalEl) totalEl.textContent = '$' + total.toFixed(2);
}

function applyCoupon() {
    calculateTotals();
    showToast('Coupon applied!');
}

function checkout() {
    const cart = loadCart();
    if (cart.length === 0) { showToast('Cart is empty!'); return; }
    if (!confirm('Proceed to checkout? This will clear your cart.')) return;
    localStorage.removeItem(CART_KEY);
    updateCartCount();
    renderCart();
    calculateTotals();
    showToast('Order placed successfully! Thank you for your purchase.');
}

// ==============================================
// Modal Functions
// ==============================================
function openModal(id) {
    const products = loadProducts();
    const p = products.find(pr => pr.id === id);
    if (!p) return;
    const overlay = document.getElementById('product-modal');
    const content = document.getElementById('modal-content');
    if (!overlay || !content) return;
    content.innerHTML = `
        <span class="close-modal" onclick="closeModal()">&times;</span>
        <img src="${p.image}" alt="${p.name}" class="modal-product-image" onclick="openLightbox('${p.image}')" onerror="this.src='images/placeholder.jpg'">
        <div class="product-details">
            <h3>${p.name}</h3>
            <p class="meta">Category: ${p.category} | Stock: ${p.stock}</p>
            <p class="price">$${p.price.toFixed(2)}</p>
            <p style="margin-top:1rem;">${p.description}</p>
            <button class="btn btn-primary add-to-cart-btn" onclick="addToCart(${p.id});closeModal();">Add to Cart</button>
        </div>`;
    overlay.classList.add('active');
}

function closeModal() {
    const overlay = document.getElementById('product-modal');
    if (overlay) overlay.classList.remove('active');
}

function openLightbox(src) {
    const lb = document.getElementById('lightbox');
    const img = document.getElementById('lightbox-img');
    if (!lb || !img) return;
    img.src = src;
    lb.classList.add('active');
}

function closeLightbox() {
    const lb = document.getElementById('lightbox');
    if (lb) lb.classList.remove('active');
}

// ==============================================
// Toast Notification
// ==============================================
function showToast(msg) {
    const toast = document.getElementById('toast');
    if (!toast) { alert(msg); return; }
    toast.textContent = msg;
    toast.style.display = 'block';
    clearTimeout(toast._timeout);
    toast._timeout = setTimeout(() => { toast.style.display = 'none'; }, 2000);
}

// ==============================================
// Carousel
// ==============================================
function initCarousel() {
    const slides = document.querySelector('.carousel-slides');
    if (!slides) return;
    const totalSlides = slides.children.length;
    const prev = document.querySelector('.carousel-prev');
    const next = document.querySelector('.carousel-next');

    function goToSlide(index) {
        currentSlide = (index + totalSlides) % totalSlides;
        slides.style.transform = 'translateX(-' + (currentSlide * 100) + '%)';
    }
    if (prev && next) {
        prev.addEventListener('click', () => { goToSlide(currentSlide - 1); resetAutoSlide(); });
        next.addEventListener('click', () => { goToSlide(currentSlide + 1); resetAutoSlide(); });
    }
    let autoInt = setInterval(() => goToSlide(currentSlide + 1), 3000);
    function resetAutoSlide() { clearInterval(autoInt); autoInt = setInterval(() => goToSlide(currentSlide + 1), 3000); }
}

// ==============================================
// Admin CRUD Functions
// ==============================================
function openEditModal(id) {
    const products = loadProducts();
    const p = products.find(pr => pr.id === id);
    if (!p) return;
    document.getElementById('edit-product-id').value = p.id;
    document.getElementById('edit-product-name').value = p.name;
    document.getElementById('edit-product-price').value = p.price;
    document.getElementById('edit-product-category').value = p.category;
    document.getElementById('edit-product-stock').value = p.stock;
    document.getElementById('edit-product-image').value = p.image;
    document.getElementById('edit-product-desc').value = p.description;
    document.getElementById('edit-modal').classList.add('active');
}

function closeEditModal() {
    document.getElementById('edit-modal').classList.remove('active');
}

function updateProduct(e) {
    e.preventDefault();
    const id = parseInt(document.getElementById('edit-product-id').value);
    const products = loadProducts();
    const idx = products.findIndex(p => p.id === id);
    if (idx === -1) return;
    products[idx] = {
        id, name: document.getElementById('edit-product-name').value,
        price: parseFloat(document.getElementById('edit-product-price').value),
        category: document.getElementById('edit-product-category').value,
        stock: parseInt(document.getElementById('edit-product-stock').value),
        image: document.getElementById('edit-product-image').value,
        description: document.getElementById('edit-product-desc').value
    };
    saveProducts(products);
    closeEditModal();
    renderProductGrid();
    showToast('Product updated!');
}

function deleteProduct(id) {
    if (!confirm('Delete this product permanently?')) return;
    let products = loadProducts();
    products = products.filter(p => p.id !== id);
    saveProducts(products);
    renderProductGrid();
    showToast('Product deleted!');
}

function addNewProduct(e) {
    e.preventDefault();
    const products = loadProducts();
    const newId = products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;
    products.push({
        id: newId,
        name: document.getElementById('pname').value,
        price: parseFloat(document.getElementById('pprice').value),
        category: document.getElementById('pcategory').value,
        stock: parseInt(document.getElementById('pstock').value),
        image: document.getElementById('pimage').value || 'images/placeholder.jpg',
        description: document.getElementById('pdesc').value
    });
    saveProducts(products);
    document.getElementById('add-product-form').reset();
    renderProductGrid();
    showToast('Product added!');
}

// ==============================================
// Admin Login Functions
// ==============================================
function handleLogin(e) {
    e.preventDefault();
    const user = document.getElementById('username').value;
    const pass = document.getElementById('password').value;
    if (user === VALID_USERNAME && pass === VALID_PASSWORD) {
        setLoginCookie();
        showToast('Login successful!');
        setTimeout(() => location.reload(), 500);
    } else {
        showToast('Invalid credentials!');
    }
}

function handleLogout() {
    clearLoginCookie();
    showToast('Logged out!');
    setTimeout(() => location.reload(), 500);
}

function updateAuthUI() {
    const loginBtn = document.getElementById('login-btn');
    const logoutBtn = document.getElementById('logout-btn');
    const addSection = document.getElementById('add-product-section');
    const loggedIn = isLoggedIn();
    if (loginBtn) loginBtn.classList.toggle('hidden', loggedIn);
    if (logoutBtn) logoutBtn.classList.toggle('hidden', !loggedIn);
    if (addSection) addSection.classList.toggle('hidden', !loggedIn);
}

// ==============================================
// Customer Registration (Admin Page)
// ==============================================
function registerCustomer(e) {
    e.preventDefault();
    const customer = {
        id: Date.now(),
        username: document.getElementById('cust-username').value,
        fullName: document.getElementById('cust-fullname').value,
        email: document.getElementById('cust-email').value,
        phone: document.getElementById('cust-phone').value,
        password: document.getElementById('cust-password').value
    };
    const customers = JSON.parse(localStorage.getItem(CUSTOMERS_KEY) || '[]');
    customers.push(customer);
    localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(customers));
    document.getElementById('register-form').reset();
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('register-ack').classList.remove('hidden');
    document.getElementById('ack-details').innerHTML = `
        <strong>${customer.fullName}</strong><br>
        Username: ${customer.username}<br>
        Email: ${customer.email}<br>
        Phone: ${customer.phone}`;
    showToast('Customer registered successfully!');
}

// ==============================================
// Support Form
// ==============================================
function submitSupport(e) {
    e.preventDefault();
    const msg = {
        id: Date.now(),
        name: document.getElementById('support-name').value,
        email: document.getElementById('support-email').value,
        message: document.getElementById('support-message').value,
        date: new Date().toISOString()
    };
    const messages = JSON.parse(localStorage.getItem(SUPPORT_KEY) || '[]');
    messages.push(msg);
    localStorage.setItem(SUPPORT_KEY, JSON.stringify(messages));
    document.getElementById('support-form').reset();
    showToast('Support message sent! We will reply within 24 hours.');
}

// ==============================================
// Feedback Form with Star Rating
// ==============================================
function initStarRating() {
    const stars = document.querySelectorAll('.star-rating .star');
    if (!stars.length) return;
    stars.forEach((star, i) => {
        star.addEventListener('click', () => {
            selectedRating = i + 1;
            stars.forEach((s, j) => s.classList.toggle('active', j < selectedRating));
        });
        star.addEventListener('mouseenter', () => {
            stars.forEach((s, j) => s.classList.toggle('active', j <= i));
        });
    });
    const container = document.querySelector('.star-rating');
    if (container) {
        container.addEventListener('mouseleave', () => {
            stars.forEach((s, j) => s.classList.toggle('active', j < selectedRating));
        });
    }
}

function submitFeedback(e) {
    e.preventDefault();
    if (selectedRating === 0) { showToast('Please select a rating!'); return; }
    const feedback = {
        id: Date.now(),
        name: document.getElementById('fb-name').value,
        email: document.getElementById('fb-email').value,
        rating: selectedRating,
        comment: document.getElementById('fb-comment').value,
        date: new Date().toISOString()
    };
    const list = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || '[]');
    list.unshift(feedback);
    localStorage.setItem(FEEDBACK_KEY, JSON.stringify(list));
    document.getElementById('feedback-form').reset();
    selectedRating = 0;
    document.querySelectorAll('.star-rating .star').forEach(s => s.classList.remove('active'));
    renderFeedbackList();
    showToast('Thank you for your feedback!');
}

function renderFeedbackList() {
    const container = document.getElementById('feedback-list');
    if (!container) return;
    const list = JSON.parse(localStorage.getItem(FEEDBACK_KEY) || '[]');
    if (list.length === 0) {
        container.innerHTML = '<p style="color:#999;text-align:center;padding:2rem;">No feedback yet. Be the first to share!</p>';
        return;
    }
    container.innerHTML = list.map(f => `
        <div class="feedback-card">
            <div class="stars">${'★'.repeat(f.rating)}${'☆'.repeat(5-f.rating)}</div>
            <p class="comment">${f.comment}</p>
            <p class="author">— ${f.name} · ${new Date(f.date).toLocaleDateString()}</p>
        </div>`).join('');
}

// ==============================================
// FAQ Toggle
// ==============================================
function initFAQ() {
    document.querySelectorAll('.faq-item h4').forEach(h => {
        h.addEventListener('click', () => h.parentElement.classList.toggle('open'));
    });
}

// ==============================================
// Category Filter Buttons
// ==============================================
function filterByCategory(category) {
    document.querySelectorAll('.category-filter .filter-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.category === category || (category === '' && b.dataset.category === ''));
    });
    renderProductGrid(category || null);
}

// ==============================================
// Page Initialization
// ==============================================
function initPage() {
    updateCartCount();
    updateAuthUI();
    initCarousel();
    initStarRating();
    initFAQ();

    // Page-specific initializations
    if (document.getElementById('product-grid')) initProducts();
    if (document.getElementById('featured-products')) renderFeaturedProducts();
    if (document.getElementById('cart-items')) { renderCart(); renderSaved(); calculateTotals(); }
    if (document.getElementById('feedback-list')) renderFeedbackList();

    // Form listeners
    var el = document.getElementById('login-form'); if (el) el.addEventListener('submit', handleLogin);
    el = document.getElementById('logout-btn'); if (el) el.addEventListener('click', handleLogout);
    el = document.getElementById('add-product-form'); if (el) el.addEventListener('submit', addNewProduct);
    el = document.getElementById('edit-product-form'); if (el) el.addEventListener('submit', updateProduct);
    el = document.getElementById('support-form'); if (el) el.addEventListener('submit', submitSupport);
    el = document.getElementById('feedback-form'); if (el) el.addEventListener('submit', submitFeedback);
    el = document.getElementById('register-form'); if (el) el.addEventListener('submit', registerCustomer);
    el = document.getElementById('coupon-code'); if (el) el.addEventListener('input', calculateTotals);
    el = document.getElementById('shipping-select'); if (el) el.addEventListener('change', calculateTotals);

    // Modal close - click outside
    el = document.getElementById('product-modal'); if (el) el.addEventListener('click', function(e) { if (e.target.id === 'product-modal') closeModal(); });
    el = document.getElementById('lightbox'); if (el) el.addEventListener('click', closeLightbox);
    el = document.getElementById('edit-modal'); if (el) el.addEventListener('click', function(e) { if (e.target.id === 'edit-modal') closeEditModal(); });
    el = document.getElementById('login-modal'); if (el) el.addEventListener('click', function(e) { if (e.target.id === 'login-modal') document.getElementById('login-modal').classList.remove('active'); });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPage);
} else {
    initPage();
}
