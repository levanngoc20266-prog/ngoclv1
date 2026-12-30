const API_URL = 'https://fakestoreapi.com/products';

const CATEGORY_LABELS = {
  all: 'Tất cả',
  electronics: 'Điện tử',
  jewelery: 'Trang sức',
  "men's clothing": 'Thời trang nam',
  "women's clothing": 'Thời trang nữ',
};

const state = {
  products: [],
  selectedCategory: 'all',
  searchQuery: '',
  sortBy: 'default',
};

const els = {
  grid: document.getElementById('product-grid'),
  categoryFilters: document.getElementById('category-filters'),
  searchInput: document.getElementById('search-input'),
  sortSelect: document.getElementById('sort-select'),
  resultsCount: document.getElementById('results-count'),
  activeCategoryLabel: document.getElementById('active-category-label'),
  errorState: document.getElementById('error-state'),
  errorMessage: document.getElementById('error-message'),
  emptyState: document.getElementById('empty-state'),
  reloadBtn: document.getElementById('reload-btn'),
  retryBtn: document.getElementById('retry-btn'),
  resetBtn: document.getElementById('reset-btn'),
  modal: document.getElementById('product-modal'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  modalDoneBtn: document.getElementById('modal-done-btn'),
  modalImage: document.getElementById('modal-image'),
  modalCategory: document.getElementById('modal-category'),
  modalTitle: document.getElementById('modal-title'),
  modalRating: document.getElementById('modal-rating'),
  modalPrice: document.getElementById('modal-price'),
  modalDescription: document.getElementById('modal-description'),
};

function getCategoryLabel(category) {
  if (CATEGORY_LABELS[category]) {
    return CATEGORY_LABELS[category];
  }
  return category.charAt(0).toUpperCase() + category.slice(1);
}

function formatPrice(price) {
  return `$${Number(price).toFixed(2)}`;
}

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function renderSkeletons(count = 8) {
  els.errorState.classList.add('hidden');
  els.emptyState.classList.add('hidden');
  els.grid.classList.remove('hidden');
  els.resultsCount.textContent = 'Đang tải dữ liệu từ API...';

  const fragment = document.createDocumentFragment();
  for (let i = 0; i < count; i += 1) {
    const card = document.createElement('div');
    card.className = 'skeleton-card';
    card.innerHTML = `
      <div class="skeleton-block skeleton-img"></div>
      <div class="skeleton-content">
        <div class="skeleton-block skeleton-pill"></div>
        <div class="skeleton-block skeleton-line"></div>
        <div class="skeleton-block skeleton-line short"></div>
        <div class="skeleton-block skeleton-bottom"></div>
      </div>
    `;
    fragment.appendChild(card);
  }
  els.grid.innerHTML = '';
  els.grid.appendChild(fragment);
}

function renderCategoryButtons(products) {
  const uniqueCategories = Array.from(new Set(products.map((item) => item.category)));
  const allCategories = ['all', ...uniqueCategories];

  els.categoryFilters.innerHTML = '';
  const fragment = document.createDocumentFragment();

  allCategories.forEach((category) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'category-btn';
    if (category === state.selectedCategory) {
      btn.classList.add('active');
    }
    btn.dataset.category = category;
    btn.textContent = getCategoryLabel(category);
    btn.addEventListener('click', () => {
      state.selectedCategory = category;
      updateActiveCategoryUI();
      renderProducts();
    });
    fragment.appendChild(btn);
  });

  els.categoryFilters.appendChild(fragment);
}

function updateActiveCategoryUI() {
  const buttons = els.categoryFilters.querySelectorAll('.category-btn');
  buttons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.category === state.selectedCategory);
  });
  els.activeCategoryLabel.textContent = `Danh mục: ${getCategoryLabel(state.selectedCategory)}`;
}

function getFilteredProducts() {
  const keyword = normalizeText(state.searchQuery);

  let result = state.products.filter((product) => {
    const matchCategory =
      state.selectedCategory === 'all' || product.category === state.selectedCategory;
    if (!matchCategory) return false;

    if (!keyword) return true;
    const title = normalizeText(product.title);
    const categoryLabel = normalizeText(getCategoryLabel(product.category));
    return title.includes(keyword) || categoryLabel.includes(keyword);
  });

  if (state.sortBy === 'price-asc') {
    result = [...result].sort((a, b) => a.price - b.price);
  } else if (state.sortBy === 'price-desc') {
    result = [...result].sort((a, b) => b.price - a.price);
  } else if (state.sortBy === 'rating-desc') {
    result = [...result].sort((a, b) => (b.rating?.rate || 0) - (a.rating?.rate || 0));
  }

  return result;
}

function createProductCard(product) {
  const card = document.createElement('article');
  card.className = 'product-card';

  const thumb = document.createElement('div');
  thumb.className = 'product-thumb';
  thumb.setAttribute('role', 'button');
  thumb.setAttribute('tabindex', '0');
  thumb.setAttribute('aria-label', `Xem chi tiết ${product.title}`);

  const img = document.createElement('img');
  img.src = product.image;
  img.alt = product.title;
  img.loading = 'lazy';
  thumb.appendChild(img);

  const body = document.createElement('div');
  body.className = 'product-body';

  const badge = document.createElement('span');
  badge.className = 'badge';
  badge.textContent = getCategoryLabel(product.category);

  const title = document.createElement('h2');
  title.className = 'product-title';
  title.textContent = product.title;
  title.title = product.title;

  const rating = document.createElement('div');
  rating.className = 'product-rating';
  const rate = product.rating?.rate ?? 0;
  const count = product.rating?.count ?? 0;
  const star = document.createElement('span');
  star.className = 'rating-star';
  star.textContent = `★ ${rate.toFixed(1)}`;
  const reviewCount = document.createElement('span');
  reviewCount.textContent = `(${count} đánh giá)`;
  rating.append(star, reviewCount);

  const footer = document.createElement('div');
  footer.className = 'product-footer';

  const price = document.createElement('span');
  price.className = 'product-price';
  price.textContent = formatPrice(product.price);

  const detailBtn = document.createElement('button');
  detailBtn.type = 'button';
  detailBtn.className = 'btn-detail';
  detailBtn.textContent = 'Chi tiết';

  footer.append(price, detailBtn);
  body.append(badge, title, rating, footer);
  card.append(thumb, body);

  const handleOpen = () => openModal(product);
  thumb.addEventListener('click', handleOpen);
  thumb.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleOpen();
    }
  });
  title.addEventListener('click', handleOpen);
  detailBtn.addEventListener('click', handleOpen);

  return card;
}

function renderProducts() {
  const filtered = getFilteredProducts();
  els.resultsCount.textContent = `Hiển thị ${filtered.length} / ${state.products.length} sản phẩm`;
  els.activeCategoryLabel.textContent = `Danh mục: ${getCategoryLabel(state.selectedCategory)}`;

  els.errorState.classList.add('hidden');

  if (filtered.length === 0) {
    els.grid.innerHTML = '';
    els.grid.classList.add('hidden');
    els.emptyState.classList.remove('hidden');
    return;
  }

  els.emptyState.classList.add('hidden');
  els.grid.classList.remove('hidden');

  const fragment = document.createDocumentFragment();
  filtered.forEach((product) => {
    fragment.appendChild(createProductCard(product));
  });

  els.grid.innerHTML = '';
  els.grid.appendChild(fragment);
}

function openModal(product) {
  els.modalImage.src = product.image;
  els.modalImage.alt = product.title;
  els.modalCategory.textContent = getCategoryLabel(product.category);
  els.modalTitle.textContent = product.title;
  const rate = product.rating?.rate ?? 0;
  const count = product.rating?.count ?? 0;
  els.modalRating.innerHTML = '';
  const starSpan = document.createElement('span');
  starSpan.className = 'rating-star';
  starSpan.textContent = `★ ${rate.toFixed(1)}`;
  const countSpan = document.createElement('span');
  countSpan.textContent = `· ${count} lượt đánh giá`;
  els.modalRating.append(starSpan, countSpan);

  els.modalPrice.textContent = formatPrice(product.price);
  els.modalDescription.textContent = product.description;

  els.modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  els.modal.classList.add('hidden');
  document.body.style.overflow = '';
}

async function fetchProducts() {
  els.reloadBtn.disabled = true;
  els.reloadBtn.classList.add('is-spinning');
  renderSkeletons(8);

  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error(`Lỗi máy chủ (HTTP ${response.status})`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error('Dữ liệu trả về từ API không đúng định dạng mảng.');
    }

    state.products = data;
    renderCategoryButtons(data);
    renderProducts();
  } catch (error) {
    els.grid.innerHTML = '';
    els.grid.classList.add('hidden');
    els.emptyState.classList.add('hidden');
    els.errorState.classList.remove('hidden');
    els.resultsCount.textContent = 'Không tải được dữ liệu';
    els.errorMessage.textContent =
      error instanceof Error && error.message
        ? `${error.message}. Hãy kiểm tra kết nối mạng và nhấn "Thử lại".`
        : 'Vui lòng kiểm tra kết nối mạng và thử lại.';
  } finally {
    els.reloadBtn.disabled = false;
    els.reloadBtn.classList.remove('is-spinning');
  }
}

// Event listeners
els.searchInput.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  renderProducts();
});

els.sortSelect.addEventListener('change', (e) => {
  state.sortBy = e.target.value;
  renderProducts();
});

els.reloadBtn.addEventListener('click', fetchProducts);
els.retryBtn.addEventListener('click', fetchProducts);

els.resetBtn.addEventListener('click', () => {
  state.selectedCategory = 'all';
  state.searchQuery = '';
  state.sortBy = 'default';
  els.searchInput.value = '';
  els.sortSelect.value = 'default';
  updateActiveCategoryUI();
  renderProducts();
});

els.modalCloseBtn.addEventListener('click', closeModal);
els.modalDoneBtn.addEventListener('click', closeModal);
els.modal.addEventListener('click', (e) => {
  if (e.target === els.modal) closeModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !els.modal.classList.contains('hidden')) {
    closeModal();
  }
});

// Initialize
fetchProducts();
