/* =============================================
   GroceryHub — app.js
   ============================================= */

// ── State ────────────────────────────────────
let inventory = JSON.parse(localStorage.getItem('gh_inventory')) || [];
let shoppingList = JSON.parse(localStorage.getItem('gh_shopping')) || [];
let activityLog = JSON.parse(localStorage.getItem('gh_activity')) || [];
let nextId = parseInt(localStorage.getItem('gh_nextId')) || 1;

// ── Save helpers ─────────────────────────────
function save() {
  localStorage.setItem('gh_inventory', JSON.stringify(inventory));
  localStorage.setItem('gh_shopping', JSON.stringify(shoppingList));
  localStorage.setItem('gh_activity', JSON.stringify(activityLog));
  localStorage.setItem('gh_nextId', nextId);
}

function logActivity(msg) {
  activityLog.unshift({ msg, time: Date.now() });
  if (activityLog.length > 20) activityLog.pop();
}

// ── Toast ─────────────────────────────────────
function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast ${type} show`;
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ── Tab Navigation ────────────────────────────
const navBtns = document.querySelectorAll('.nav-btn');
const tabs = document.querySelectorAll('.tab-content');
const pageTitle = document.getElementById('pageTitle');

navBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    navBtns.forEach(b => b.classList.remove('active'));
    tabs.forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    pageTitle.textContent = btn.dataset.tab.charAt(0).toUpperCase() + btn.dataset.tab.slice(1);
    if (btn.dataset.tab === 'dashboard') renderDashboard();
    if (btn.dataset.tab === 'inventory') renderInventory();
    if (btn.dataset.tab === 'shopping') renderShopping();
    if (btn.dataset.tab === 'expiry') renderExpiry();
  });
});

// ── Modal ─────────────────────────────────────
const modalOverlay = document.getElementById('modalOverlay');
const openAddModalBtn = document.getElementById('openAddModal');

function openModal(item = null) {
  document.getElementById('modalTitle').textContent = item ? 'Edit Item' : 'Add New Item';
  document.getElementById('editItemId').value = item ? item.id : '';
  document.getElementById('itemName').value = item ? item.name : '';
  document.getElementById('itemCategory').value = item ? item.category : '';
  document.getElementById('itemQuantity').value = item ? item.quantity : '';
  document.getElementById('itemUnit').value = item ? item.unit : 'pcs';
  document.getElementById('itemMinStock').value = item ? item.minStock : '';
  document.getElementById('itemExpiry').value = item ? item.expiry : '';
  document.getElementById('itemPrice').value = item ? item.price : '';
  document.getElementById('itemNotes').value = item ? item.notes : '';
  modalOverlay.classList.add('open');
  document.getElementById('itemName').focus();
}

function closeModal() { modalOverlay.classList.remove('open'); }

openAddModalBtn.addEventListener('click', () => openModal());
document.getElementById('closeModal').addEventListener('click', closeModal);
document.getElementById('cancelModal').addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e => { if (e.target === modalOverlay) closeModal(); });

document.getElementById('saveItem').addEventListener('click', () => {
  const name = document.getElementById('itemName').value.trim();
  const category = document.getElementById('itemCategory').value;
  const quantity = parseFloat(document.getElementById('itemQuantity').value);
  if (!name) { showToast('Item name is required!', 'error'); return; }
  if (!category) { showToast('Please select a category!', 'error'); return; }
  if (isNaN(quantity) || quantity < 0) { showToast('Enter a valid quantity!', 'error'); return; }

  const editId = document.getElementById('editItemId').value;
  const item = {
    id: editId ? parseInt(editId) : nextId++,
    name,
    category,
    quantity,
    unit: document.getElementById('itemUnit').value,
    minStock: parseFloat(document.getElementById('itemMinStock').value) || 2,
    expiry: document.getElementById('itemExpiry').value,
    price: parseFloat(document.getElementById('itemPrice').value) || 0,
    notes: document.getElementById('itemNotes').value.trim(),
    createdAt: Date.now(),
  };

  if (editId) {
    const idx = inventory.findIndex(i => i.id === parseInt(editId));
    inventory[idx] = item;
    logActivity(`Updated "${name}"`);
    showToast(`"${name}" updated!`, 'success');
  } else {
    inventory.push(item);
    logActivity(`Added "${name}"`);
    showToast(`"${name}" added to inventory!`, 'success');
  }
  save();
  closeModal();
  renderInventory();
  renderDashboard();
});

// ── Inventory ─────────────────────────────────
const catColors = {
  'Fruits & Vegetables': '#4ade80',
  'Dairy & Eggs':        '#facc15',
  'Meat & Seafood':      '#f87171',
  'Bakery':              '#fb923c',
  'Beverages':           '#60a5fa',
  'Snacks':              '#a78bfa',
  'Frozen Foods':        '#67e8f9',
  'Pantry & Dry Goods':  '#fbbf24',
  'Household':           '#94a3b8',
  'Other':               '#e2e8f0',
};

const catEmoji = {
  'Fruits & Vegetables': '🥦',
  'Dairy & Eggs':        '🥛',
  'Meat & Seafood':      '🥩',
  'Bakery':              '🍞',
  'Beverages':           '🥤',
  'Snacks':              '🍿',
  'Frozen Foods':        '🧊',
  'Pantry & Dry Goods':  '🫙',
  'Household':           '🧹',
  'Other':               '📦',
};

function getExpiryStatus(expiry) {
  if (!expiry) return null;
  const now = new Date();
  const exp = new Date(expiry);
  const diff = Math.floor((exp - now) / 86400000);
  return diff;
}

function renderInventory() {
  const container = document.getElementById('inventoryContainer');
  const catFilter = document.getElementById('filterCategory').value;
  const stockFilter = document.getElementById('filterStock').value;
  const sortVal = document.getElementById('sortBy').value;
  const search = document.getElementById('globalSearch').value.toLowerCase();

  let items = [...inventory];
  if (catFilter) items = items.filter(i => i.category === catFilter);
  if (stockFilter === 'low') items = items.filter(i => i.quantity <= i.minStock);
  if (stockFilter === 'ok') items = items.filter(i => i.quantity > i.minStock);
  if (search) items = items.filter(i => i.name.toLowerCase().includes(search) || i.category.toLowerCase().includes(search));

  if (sortVal === 'name') items.sort((a, b) => a.name.localeCompare(b.name));
  if (sortVal === 'quantity') items.sort((a, b) => a.quantity - b.quantity);
  if (sortVal === 'expiry') items.sort((a, b) => (a.expiry || 'z') < (b.expiry || 'z') ? -1 : 1);
  if (sortVal === 'category') items.sort((a, b) => a.category.localeCompare(b.category));

  if (items.length === 0) {
    container.innerHTML = `<div class="empty-inventory"><span class="empty-icon">🛒</span>No items found.<br><span style="font-size:0.85rem">Add some items to get started!</span></div>`;
    return;
  }

  container.innerHTML = items.map(item => {
    const daysLeft = getExpiryStatus(item.expiry);
    const isLow = item.quantity <= item.minStock;
    const isExpired = daysLeft !== null && daysLeft < 0;
    let statusClass = 'status-ok';
    if (isExpired) statusClass = 'status-expired';
    else if (isLow) statusClass = 'status-low';

    let expiryHtml = '';
    if (item.expiry) {
      let expiryClass = '';
      let expiryText = '';
      if (daysLeft < 0) { expiryClass = 'danger'; expiryText = 'Expired'; }
      else if (daysLeft <= 3) { expiryClass = 'danger'; expiryText = `${daysLeft}d left`; }
      else if (daysLeft <= 7) { expiryClass = 'warn'; expiryText = `${daysLeft}d left`; }
      else { expiryText = new Date(item.expiry).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); }
      expiryHtml = `<div class="item-expiry ${expiryClass}"><i class="fas fa-calendar-days"></i> ${expiryText}</div>`;
    }

    return `
      <div class="item-card ${statusClass}" data-id="${item.id}">
        <div class="item-top">
          <div>
            <div class="item-name">${item.name}</div>
            <div class="item-cat">${catEmoji[item.category] || '📦'} ${item.category}</div>
          </div>
          <div class="item-actions">
            <button class="icon-btn" onclick="openEditItem(${item.id})" title="Edit"><i class="fas fa-pen"></i></button>
            <button class="icon-btn del" onclick="deleteItem(${item.id})" title="Delete"><i class="fas fa-trash"></i></button>
          </div>
        </div>
        <div class="item-meta">
          <div>
            <div class="item-qty">${item.quantity}<span> ${item.unit}</span></div>
            ${isLow && !isExpired ? '<div style="font-size:0.72rem;color:var(--accent-yellow);margin-top:2px"><i class="fas fa-triangle-exclamation"></i> Low Stock</div>' : ''}
          </div>
          <div style="text-align:right">
            ${expiryHtml}
            ${item.price ? `<div class="item-price">₹${item.price}/${item.unit}</div>` : ''}
          </div>
        </div>
        <div class="qty-controls">
          <button class="qty-btn" onclick="adjustQty(${item.id}, -1)"><i class="fas fa-minus"></i></button>
          <span style="font-size:0.82rem;color:var(--text-muted)">Quick Adjust</span>
          <button class="qty-btn" onclick="adjustQty(${item.id}, 1)"><i class="fas fa-plus"></i></button>
          <button class="icon-btn" onclick="addToShoppingFromInventory(${item.id})" title="Add to Shopping List" style="margin-left:auto">
            <i class="fas fa-basket-shopping"></i>
          </button>
        </div>
      </div>`;
  }).join('');
}

function openEditItem(id) {
  const item = inventory.find(i => i.id === id);
  if (item) openModal(item);
}

function deleteItem(id) {
  const item = inventory.find(i => i.id === id);
  if (!item) return;
  if (!confirm(`Delete "${item.name}"?`)) return;
  inventory = inventory.filter(i => i.id !== id);
  logActivity(`Deleted "${item.name}"`);
  save();
  renderInventory();
  renderDashboard();
  showToast(`"${item.name}" deleted.`, 'info');
}

function adjustQty(id, delta) {
  const item = inventory.find(i => i.id === id);
  if (!item) return;
  item.quantity = Math.max(0, item.quantity + delta);
  save();
  renderInventory();
  renderDashboard();
}

function addToShoppingFromInventory(id) {
  const item = inventory.find(i => i.id === id);
  if (!item) return;
  addToShoppingList(item.name, 1, item.category);
}

// ── Inventory Controls ────────────────────────
document.getElementById('filterCategory').addEventListener('change', renderInventory);
document.getElementById('filterStock').addEventListener('change', renderInventory);
document.getElementById('sortBy').addEventListener('change', renderInventory);
document.getElementById('globalSearch').addEventListener('input', renderInventory);

document.getElementById('gridViewBtn').addEventListener('click', () => {
  document.getElementById('inventoryContainer').className = 'inventory-container grid-view';
  document.getElementById('gridViewBtn').classList.add('active');
  document.getElementById('listViewBtn').classList.remove('active');
});
document.getElementById('listViewBtn').addEventListener('click', () => {
  document.getElementById('inventoryContainer').className = 'inventory-container list-view';
  document.getElementById('listViewBtn').classList.add('active');
  document.getElementById('gridViewBtn').classList.remove('active');
});

// ── Shopping List ─────────────────────────────
function addToShoppingList(name, qty, cat) {
  if (!name) return;
  shoppingList.push({ id: Date.now(), name, qty, cat, checked: false });
  logActivity(`Added "${name}" to shopping list`);
  save();
  renderShopping();
  showToast(`"${name}" added to shopping list!`);
}

document.getElementById('addShoppingItem').addEventListener('click', () => {
  const name = document.getElementById('shoppingItemName').value.trim();
  const qty = parseInt(document.getElementById('shoppingItemQty').value) || 1;
  const cat = document.getElementById('shoppingItemCat').value;
  if (!name) { showToast('Enter an item name!', 'error'); return; }
  addToShoppingList(name, qty, cat);
  document.getElementById('shoppingItemName').value = '';
  document.getElementById('shoppingItemQty').value = 1;
});

document.getElementById('shoppingItemName').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('addShoppingItem').click();
});

document.getElementById('clearChecked').addEventListener('click', () => {
  shoppingList = shoppingList.filter(i => !i.checked);
  save(); renderShopping();
  showToast('Checked items cleared.', 'info');
});
document.getElementById('clearAll').addEventListener('click', () => {
  if (!shoppingList.length) return;
  if (!confirm('Clear entire shopping list?')) return;
  shoppingList = [];
  save(); renderShopping();
  showToast('Shopping list cleared.', 'info');
});

function renderShopping() {
  const list = document.getElementById('shoppingList');
  const countBadge = document.getElementById('shoppingCount');
  const progressText = document.getElementById('shoppingProgress');
  const progressBar = document.getElementById('shoppingProgressBar');

  countBadge.textContent = shoppingList.length;
  const done = shoppingList.filter(i => i.checked).length;
  const total = shoppingList.length;
  progressText.textContent = `${done} / ${total} items done`;
  progressBar.style.width = total ? `${(done / total) * 100}%` : '0%';

  if (!shoppingList.length) {
    list.innerHTML = '<li class="empty-msg">Your list is empty. Add items above!</li>';
    return;
  }
  list.innerHTML = shoppingList.map(item => `
    <li class="shopping-item ${item.checked ? 'checked' : ''}" data-id="${item.id}">
      <div class="shop-check ${item.checked ? 'checked' : ''}" onclick="toggleShoppingItem(${item.id})"></div>
      <div style="flex:1">
        <div class="shop-name">${item.name}</div>
        <div class="shop-cat">${catEmoji[item.cat] || '📦'} ${item.cat}</div>
      </div>
      <div class="shop-qty">${item.qty} pcs</div>
      <button class="icon-btn shop-del" onclick="removeShoppingItem(${item.id})"><i class="fas fa-xmark"></i></button>
    </li>
  `).join('');
}

function toggleShoppingItem(id) {
  const item = shoppingList.find(i => i.id === id);
  if (item) { item.checked = !item.checked; save(); renderShopping(); }
}
function removeShoppingItem(id) {
  shoppingList = shoppingList.filter(i => i.id !== id);
  save(); renderShopping();
}

// ── Expiry Tracker ────────────────────────────
let expiryFilter = 'all';
document.querySelectorAll('.pill[data-filter]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.pill[data-filter]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    expiryFilter = btn.dataset.filter;
    renderExpiry();
  });
});

function renderExpiry() {
  const container = document.getElementById('expiryList');
  const now = new Date();
  let items = inventory.filter(i => i.expiry).map(i => ({
    ...i,
    daysLeft: Math.floor((new Date(i.expiry) - now) / 86400000)
  }));

  if (expiryFilter === 'expired') items = items.filter(i => i.daysLeft < 0);
  else if (expiryFilter === 'week')  items = items.filter(i => i.daysLeft >= 0 && i.daysLeft <= 7);
  else if (expiryFilter === 'month') items = items.filter(i => i.daysLeft >= 0 && i.daysLeft <= 30);
  else if (expiryFilter === 'safe')  items = items.filter(i => i.daysLeft > 30);

  items.sort((a, b) => a.daysLeft - b.daysLeft);

  if (!items.length) {
    container.innerHTML = `<div class="empty-inventory"><span class="empty-icon">📅</span>No items in this category.</div>`;
    return;
  }

  container.innerHTML = items.map(item => {
    let daysClass = 'safe', daysLabel = '';
    if (item.daysLeft < 0) { daysClass = 'expired'; daysLabel = `Expired ${Math.abs(item.daysLeft)}d ago`; }
    else if (item.daysLeft === 0) { daysClass = 'soon'; daysLabel = 'Expires today'; }
    else if (item.daysLeft <= 7) { daysClass = 'soon'; daysLabel = `${item.daysLeft} days left`; }
    else { daysLabel = `${item.daysLeft} days left`; }

    return `
      <div class="expiry-item">
        <div class="expiry-info">
          <div class="expiry-name">${item.name}</div>
          <div class="expiry-meta">
            <span>${catEmoji[item.category] || '📦'} ${item.category}</span>
            <span>Qty: ${item.quantity} ${item.unit}</span>
            ${item.notes ? `<span>📝 ${item.notes}</span>` : ''}
          </div>
        </div>
        <div style="text-align:right">
          <div class="expiry-days ${daysClass}">${daysLabel}</div>
          <div class="expiry-date">${new Date(item.expiry).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </div>
      </div>`;
  }).join('');
}

// ── Dashboard ─────────────────────────────────
function renderDashboard() {
  const now = new Date();

  // Stats
  document.getElementById('statTotal').textContent = inventory.length;
  document.getElementById('statLow').textContent = inventory.filter(i => i.quantity <= i.minStock).length;
  document.getElementById('statExpiring').textContent = inventory.filter(i => {
    if (!i.expiry) return false;
    const d = Math.floor((new Date(i.expiry) - now) / 86400000);
    return d >= 0 && d <= 7;
  }).length;
  document.getElementById('statShopping').textContent = shoppingList.length;

  // Storage bar
  const pct = Math.min(100, (inventory.length / 100) * 100);
  document.getElementById('storageBar').style.width = pct + '%';
  document.getElementById('storageText').textContent = `${inventory.length} / 100 items`;

  // Low stock
  const lowItems = inventory.filter(i => i.quantity <= i.minStock);
  const lowList = document.getElementById('lowStockList');
  if (!lowItems.length) {
    lowList.innerHTML = '<li class="empty-msg">All stocked up! 🎉</li>';
  } else {
    lowList.innerHTML = lowItems.slice(0, 5).map(i =>
      `<li>${catEmoji[i.category] || '📦'} ${i.name}<span class="alert-tag tag-yellow">${i.quantity} ${i.unit}</span></li>`
    ).join('');
  }

  // Expiring soon
  const expItems = inventory.filter(i => {
    if (!i.expiry) return false;
    const d = Math.floor((new Date(i.expiry) - now) / 86400000);
    return d >= 0 && d <= 7;
  }).sort((a, b) => new Date(a.expiry) - new Date(b.expiry));

  const expList = document.getElementById('expiringList');
  if (!expItems.length) {
    expList.innerHTML = '<li class="empty-msg">Nothing expiring soon 👍</li>';
  } else {
    expList.innerHTML = expItems.slice(0, 5).map(i => {
      const d = Math.floor((new Date(i.expiry) - now) / 86400000);
      return `<li>${catEmoji[i.category] || '📦'} ${i.name}<span class="alert-tag tag-red">${d === 0 ? 'Today' : d + 'd'}</span></li>`;
    }).join('');
  }

  // Activity
  const actList = document.getElementById('activityList');
  if (!activityLog.length) {
    actList.innerHTML = '<li class="empty-msg">No recent activity</li>';
  } else {
    actList.innerHTML = activityLog.slice(0, 6).map(a => {
      const ago = getTimeAgo(a.time);
      return `<li><i class="fas fa-clock" style="color:var(--text-muted);font-size:0.75rem"></i> ${a.msg}<span style="font-size:0.72rem;color:var(--text-muted)">${ago}</span></li>`;
    }).join('');
  }

  // Category chart
  const cats = {};
  inventory.forEach(i => { cats[i.category] = (cats[i.category] || 0) + 1; });
  const sorted = Object.entries(cats).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = sorted[0]?.[1] || 1;
  const chartColors = Object.values(catColors);
  const chartEl = document.getElementById('categoryChart');
  if (!sorted.length) {
    chartEl.innerHTML = '<div style="color:var(--text-muted);font-size:0.85rem;padding:20px 0">No inventory data yet.</div>';
  } else {
    chartEl.innerHTML = sorted.map(([cat, count], idx) =>
      `<div class="cat-row">
        <div class="cat-label"><span>${catEmoji[cat] || '📦'} ${cat}</span><span>${count}</span></div>
        <div class="cat-bar"><div class="cat-fill" style="width:${(count/max)*100}%;background:${chartColors[idx % chartColors.length]}"></div></div>
      </div>`
    ).join('');
  }
}

function getTimeAgo(ts) {
  const sec = Math.floor((Date.now() - ts) / 1000);
  if (sec < 60) return 'just now';
  if (sec < 3600) return `${Math.floor(sec/60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec/3600)}h ago`;
  return `${Math.floor(sec/86400)}d ago`;
}

// ── Init ──────────────────────────────────────
function init() {
  renderDashboard();
  renderInventory();
  renderShopping();

  // Seed sample data if first visit
  if (!inventory.length) {
    const samples = [
      { name: 'Whole Milk', category: 'Dairy & Eggs', quantity: 3, unit: 'L', minStock: 2, expiry: daysFromNow(5), price: 62, notes: 'Amul' },
      { name: 'Tomatoes', category: 'Fruits & Vegetables', quantity: 1, unit: 'kg', minStock: 1, expiry: daysFromNow(3), price: 30, notes: '' },
      { name: 'Bread', category: 'Bakery', quantity: 1, unit: 'pack', minStock: 1, expiry: daysFromNow(2), price: 45, notes: '' },
      { name: 'Rice', category: 'Pantry & Dry Goods', quantity: 5, unit: 'kg', minStock: 2, expiry: daysFromNow(180), price: 55, notes: 'Basmati' },
      { name: 'Eggs', category: 'Dairy & Eggs', quantity: 12, unit: 'pcs', minStock: 6, expiry: daysFromNow(14), price: 8, notes: '' },
      { name: 'Mango Juice', category: 'Beverages', quantity: 2, unit: 'bottle', minStock: 1, expiry: daysFromNow(30), price: 80, notes: '' },
      { name: 'Chicken Breast', category: 'Meat & Seafood', quantity: 0.5, unit: 'kg', minStock: 0.5, expiry: daysFromNow(1), price: 280, notes: 'Frozen' },
      { name: 'Oats', category: 'Pantry & Dry Goods', quantity: 1, unit: 'pack', minStock: 1, expiry: daysFromNow(90), price: 120, notes: '' },
    ];
    samples.forEach(s => {
      inventory.push({ ...s, id: nextId++, createdAt: Date.now() });
    });
    logActivity('Sample data loaded');
    save();
    renderDashboard();
    renderInventory();
  }
}

function daysFromNow(d) {
  const dt = new Date();
  dt.setDate(dt.getDate() + d);
  return dt.toISOString().split('T')[0];
}

init();
