
const state = { products: [], categories: [], active: 'all' };
const grid = document.querySelector('#productGrid');
const filters = document.querySelector('#filters');
const count = document.querySelector('#catalogCount');
const searchInput = document.querySelector('#searchInput');
const lightbox = document.querySelector('#lightbox');
const galleryImage = lightbox.querySelector('.gallery-image');
const galleryTitle = document.querySelector('#galleryTitle');
const galleryDetails = document.querySelector('#galleryDetails');
const galleryCounter = document.querySelector('#galleryCounter');
const galleryThumbs = document.querySelector('#galleryThumbs');
const prevButton = lightbox.querySelector('.gallery-nav.prev');
const nextButton = lightbox.querySelector('.gallery-nav.next');
let activeProduct = null;
let activeImageIndex = 0;
let touchStartX = null;

const categorySwatches = {
  all: '#f8f6f2',
  silk: '#efe8dc',
  acetate: '#d8d1c5',
  brocade: '#b59a5e',
  velvet: '#171717',
  wool: '#8f877a',
  lace: '#d9c9c3',
  shoken: '#c5ae78',
  suit: '#8a2f2f',
  premium: '#a0834f',
  other: '#b8b2aa'
};

fetch('data/products.json')
  .then(response => response.json())
  .then(data => {
    state.products = data.products;
    state.categories = data.categories;
    const hero = state.products.find(item => item.id === 90 && item.images.length >= 2)
      || state.products.find(item => item.id === 90 && item.images.length)
      || state.products.find(item => item.images.length);
    const cover = hero?.images[1]?.src || hero?.images[0]?.src;
    if (cover) document.documentElement.style.setProperty('--hero-image', `url(../${cover})`);
    renderFilters();
    renderProducts();
  });

function renderFilters() {
  const all = [{ slug: 'all', label: '全部', count: state.products.length }, ...state.categories];
  filters.innerHTML = all.map(cat => `
    <button class="filter-btn" type="button" data-filter="${cat.slug}" aria-pressed="${cat.slug === state.active}">
      <span class="swatch" style="background:${categorySwatches[cat.slug] || '#ddd'}"></span>${cat.label}<span class="muted">${cat.count}</span>
    </button>
  `).join('');
  filters.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => {
      state.active = button.dataset.filter;
      renderFilters();
      renderProducts();
    });
  });
}

function renderProducts() {
  const query = searchInput.value.trim();
  let products = state.active === 'all'
    ? state.products
    : state.active === 'premium'
      ? state.products.filter(item => item.isPremium)
      : state.products.filter(item => item.fabricGroup === state.active);
  if (query) {
    const numericQuery = Number(query);
    products = products.filter(item => {
      if (Number.isFinite(numericQuery)) return item.id === numericQuery || item.name === query.padStart(3, '0');
      return item.name.includes(query);
    });
  }
  count.textContent = `${products.length} 组旗袍 · ${products.reduce((sum, item) => sum + item.images.length, 0)} 张照片`;
  if (!products.length) {
    grid.innerHTML = '<p class="empty">当前分类暂无作品</p>';
    return;
  }
  grid.innerHTML = products.map(cardTemplate).join('');
  grid.querySelectorAll('[data-product]').forEach(button => {
    button.addEventListener('click', () => {
      const product = state.products.find(item => String(item.id) === button.dataset.product);
      if (product) openGallery(product, 0);
    });
  });
}

function cardTemplate(item) {
  const cover = item.images[0];
  const media = cover
    ? `<button class="cover-button" type="button" data-product="${item.id}" aria-label="查看范笙旗袍 ${item.name} 的 ${item.images.length} 张照片">
        <img src="${cover.src}" loading="lazy" alt="范笙旗袍 ${item.name} 封面" />
       </button>
       <span class="photo-count">${item.images.length} 张照片 · 点击查看</span>`
    : '<div class="empty">暂无照片</div>';
  return `
    <article class="card">
      ${media}
      <div class="meta">
        <h3 class="product-title">范笙旗袍 ${item.name}</h3>
        <span class="tag">${item.fabricGroupLabel}</span>
        <div class="details">
          ${priceTemplate(item)}
          <div>面料：${escapeHtml(item.fabric || '未标注')}</div>
        </div>
      </div>
    </article>
  `;
}

function priceTemplate(item) {
  if (item.suit) {
    return `
      <div class="suit-price">
        <div>套装总价：${escapeHtml(item.suit.total)}</div>
        <div class="muted">上衣：${escapeHtml(item.suit.jacket)} · 旗袍：${escapeHtml(item.suit.qipao)}</div>
      </div>
    `;
  }
  return `<div class="price">价格：${escapeHtml(item.priceDisplay || item.price || '未标注')}</div>`;
}

function openGallery(product, index = 0) {
  if (!product.images.length) return;
  activeProduct = product;
  activeImageIndex = index;
  galleryTitle.textContent = `范笙旗袍 ${product.name}`;
  galleryDetails.innerHTML = galleryDetailsTemplate(product);
  lightbox.hidden = false;
  document.body.style.overflow = 'hidden';
  renderGalleryImage();
}

function closeLightbox() {
  lightbox.hidden = true;
  galleryImage.removeAttribute('src');
  galleryImage.removeAttribute('alt');
  document.body.style.overflow = '';
  activeProduct = null;
  activeImageIndex = 0;
}

function renderGalleryImage() {
  if (!activeProduct) return;
  const image = activeProduct.images[activeImageIndex];
  galleryImage.src = image.src;
  galleryImage.alt = `范笙旗袍 ${activeProduct.name} 照片 ${image.index}`;
  galleryCounter.textContent = `${activeImageIndex + 1} / ${activeProduct.images.length}`;
  galleryThumbs.innerHTML = activeProduct.images.map((thumb, index) => `
    <button class="gallery-thumb" type="button" data-index="${index}" aria-label="查看第 ${index + 1} 张" aria-current="${index === activeImageIndex}">
      <img src="${thumb.src}" alt="" />
    </button>
  `).join('');
  galleryThumbs.querySelectorAll('button').forEach(button => {
    button.addEventListener('click', () => {
      activeImageIndex = Number(button.dataset.index);
      renderGalleryImage();
    });
  });
}

function galleryDetailsTemplate(product) {
  const price = product.suit
    ? `套装总价：${escapeHtml(product.suit.total)}<br>上衣：${escapeHtml(product.suit.jacket)} · 旗袍：${escapeHtml(product.suit.qipao)}`
    : `价格：${escapeHtml(product.priceDisplay || product.price || '未标注')}`;
  return `${price}<br>面料：${escapeHtml(product.fabric || '未标注')}`;
}

function showAdjacentImage(step) {
  if (!activeProduct) return;
  const total = activeProduct.images.length;
  activeImageIndex = (activeImageIndex + step + total) % total;
  renderGalleryImage();
}

lightbox.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
prevButton.addEventListener('click', () => showAdjacentImage(-1));
nextButton.addEventListener('click', () => showAdjacentImage(1));
lightbox.addEventListener('click', event => {
  if (event.target === lightbox) closeLightbox();
});
lightbox.querySelector('.gallery-stage').addEventListener('touchstart', event => {
  touchStartX = event.changedTouches[0].clientX;
}, { passive: true });
lightbox.querySelector('.gallery-stage').addEventListener('touchend', event => {
  if (touchStartX === null) return;
  const delta = event.changedTouches[0].clientX - touchStartX;
  if (Math.abs(delta) > 44) showAdjacentImage(delta > 0 ? -1 : 1);
  touchStartX = null;
}, { passive: true });
document.addEventListener('keydown', event => {
  if (lightbox.hidden) return;
  if (event.key === 'Escape') closeLightbox();
  if (event.key === 'ArrowLeft') showAdjacentImage(-1);
  if (event.key === 'ArrowRight') showAdjacentImage(1);
});
searchInput.addEventListener('input', renderProducts);

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
