(function () {
  'use strict';

  /* Utilities */
  const q = (sel, ctx = document) => ctx.querySelector(sel);
  const qa = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* Mobile menu */
  function initMobileMenu(){
    const btn = document.getElementById('mobile-menu-button');
    const menu = document.getElementById('mobile-menu');
    if(!btn || !menu) return;
    btn.addEventListener('click', () => menu.classList.toggle('hidden'));
  }

  /* Active nav highlighting */
  function setActiveNav(){
    try {
      const links = document.querySelectorAll('header nav a[href]');
      const current = location.pathname.split('/').pop() || 'index.html';
      links.forEach(a => {
        const href = a.getAttribute('href');
        if (href === current) {
          a.classList.remove('text-gray-700');
          a.classList.add('text-blue-600','font-medium','border-b-2','border-blue-600','pb-1');
        } else {
          a.classList.remove('text-blue-600','font-medium','border-b-2','border-blue-600','pb-1');
          a.classList.add('text-gray-700','hover:text-blue-600','font-medium');
        }
      });

      const mobileLinks = document.querySelectorAll('#mobile-menu a[href]');
      mobileLinks.forEach(a => {
        if (a.getAttribute('href') === current) a.classList.add('text-blue-600');
        else a.classList.remove('text-blue-600');
      });
    } catch (e) { /* ignore */ }
  }

  /* Navigation helper for buttons/links using data-href */
  function initNavigateBtnHandler(){
    function navigateBtnHandler(e) {
      const btn = e.target.closest('button[data-href], a[data-href]');
      if (!btn) return;
      const href = btn.getAttribute('data-href');
      if (!href) return;
      if (btn.type === 'submit' && btn.form) {
        setTimeout(() => { window.location.href = href; }, 400);
        return;
      }
      btn.disabled = true;
      btn.classList.add('animate-press');
      setTimeout(() => { window.location.href = href; }, 140);
    }
    document.addEventListener('click', navigateBtnHandler);
    document.addEventListener('keydown', function(e){
      if (e.key === 'Enter' && document.activeElement && document.activeElement.matches('button[data-href]')) {
        document.activeElement.click();
      }
    });
  }

  /* Small visual helper */
  function showTempMessage(text){
    const el=document.createElement('div');
    el.className='fixed bottom-6 right-6 bg-green-600 text-white px-4 py-2 rounded shadow';
    el.textContent=text;
    document.body.appendChild(el);
    setTimeout(()=>{ el.classList.add('opacity-0'); setTimeout(()=>el.remove(),300); },1500);
  }

  /* Cart module (shared) */
  const STORAGE_KEY = 'sw_cart';
  function getCart() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch (e) { return []; } }
  function saveCart(cart){ localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); }
  function updateCartCount(){ const count = getCart().reduce((s,i)=>s+i.qty,0); const el=document.getElementById('cart-count'); const elm=document.getElementById('cart-count-mobile'); if(el) el.textContent=count; if(elm) elm.textContent=count; }
  function formatPrice(v){ return '€' + (Number(v)||0); }

  function renderCart(){ const container = document.getElementById('cart-items'); const totalEl = document.getElementById('cart-total'); if(!container) return; const cart=getCart(); container.innerHTML=''; if(cart.length===0){ container.innerHTML='<p class="text-gray-600">Your cart is empty.</p>'; totalEl.textContent='€0'; return; } let total=0; cart.forEach(item=>{ total += item.price*item.qty; const row = document.createElement('div'); row.className='flex justify-between items-center gap-2'; row.innerHTML=`<div><div class="font-medium">${item.title}</div><div class="text-sm text-gray-500">${formatPrice(item.price)} x ${item.qty}</div></div><div class="flex items-center gap-2"><button class="btn btn-secondary btn-decrease" data-id="${item.id}">-</button><div class="px-2">${item.qty}</div><button class="btn btn-secondary btn-increase" data-id="${item.id}">+</button><button class="btn btn-secondary btn-remove ml-2" data-id="${item.id}">Remove</button></div>`; container.appendChild(row); }); totalEl.textContent = formatPrice(total); attachCartHandlers(); }

  function attachCartHandlers(){ document.querySelectorAll('.btn-increase').forEach(b=>b.onclick=()=>{ changeQty(b.dataset.id,1); }); document.querySelectorAll('.btn-decrease').forEach(b=>b.onclick=()=>{ changeQty(b.dataset.id,-1); }); document.querySelectorAll('.btn-remove').forEach(b=>b.onclick=()=>{ removeItem(b.dataset.id); }); }

  function changeQty(id,delta){ const cart=getCart(); const idx=cart.findIndex(i=>i.id===id); if(idx===-1) return; cart[idx].qty=Math.max(0, cart[idx].qty+delta); if(cart[idx].qty===0) cart.splice(idx,1); saveCart(cart); renderCart(); updateCartCount(); }
  function removeItem(id){ const cart=getCart().filter(i=>i.id!==id); saveCart(cart); renderCart(); updateCartCount(); }
  function addToCart(item){ const cart=getCart(); const idx=cart.findIndex(i=>i.id===item.id); if(idx===-1) cart.push({...item, qty:1}); else cart[idx].qty += 1; saveCart(cart); updateCartCount(); showTempMessage('Added to cart'); }

  function openCart(){ const modal=document.getElementById('cart-modal'); if(!modal) return; modal.classList.remove('hidden'); modal.classList.add('flex'); renderCart(); }
  function closeCart(){ const modal=document.getElementById('cart-modal'); if(!modal) return; modal.classList.add('hidden'); modal.classList.remove('flex'); }
  function openCheckout(){ const modal=document.getElementById('checkout-modal'); if(!modal) return; modal.classList.remove('hidden'); modal.classList.add('flex'); }
  function closeCheckout(){ const modal=document.getElementById('checkout-modal'); if(!modal) return; modal.classList.add('hidden'); modal.classList.remove('flex'); }

  /* Form validation for checkout */
  function validateCheckoutForm(){
    const form = document.getElementById('checkout-form');
    if(!form) return false;
    
    const nameInput = form.querySelector('input[name="name"]');
    const emailInput = form.querySelector('input[name="email"]');
    const cardInput = form.querySelector('input[name="card"]');
    
    const name = nameInput ? nameInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';
    const card = cardInput ? cardInput.value.trim() : '';
    
    // Validate name - at least 2 characters
    if (name.length < 2) {
      showTempMessage('Please enter a valid full name');
      nameInput?.focus();
      return false;
    }
    
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showTempMessage('Please enter a valid email address');
      emailInput?.focus();
      return false;
    }
    
    // Validate card - at least 13 digits (Visa, MasterCard minimum)
    const cardDigits = card.replace(/\D/g, '');
    if (cardDigits.length < 13) {
      showTempMessage('Please enter a valid card number (minimum 13 digits)');
      cardInput?.focus();
      return false;
    }
    
    return true;
  }

  function attachGlobalClickHandlers(){
    document.addEventListener('click', function(e){
      if(e.target.closest('#cart-button')||e.target.closest('#mobile-cart-link')){ openCart(); }
      if(e.target.closest('#close-cart')){ closeCart(); }
      if(e.target.closest('#checkout-btn')){ closeCart(); openCheckout(); }
      if(e.target.closest('#cancel-checkout')){ closeCheckout(); }
      if(e.target.closest('.add-to-cart')){ const b = e.target.closest('.add-to-cart'); const item={ id: b.dataset.id, title: b.dataset.title, price: Number(b.dataset.price)||0 }; addToCart(item); }
      if(e.target.closest('#pay-btn')){ const payBtn = document.getElementById('pay-btn'); if(!payBtn) return; if(!validateCheckoutForm()) return; payBtn.disabled=true; payBtn.textContent='Processing...'; setTimeout(()=>{ payBtn.textContent='Paid'; showTempMessage('Payment successful'); localStorage.removeItem(STORAGE_KEY); updateCartCount(); closeCheckout(); },1200); }
    });
  }

  /* Pricing calculator (pricing.html) */
  function initPriceCalculator(){
    const calcBtn = document.getElementById('calculate-btn');
    const vehicleSelector = document.getElementById('vehicle-type');
    const serviceCheckboxes = qa('.service-checkbox');
    if(!calcBtn || !vehicleSelector || serviceCheckboxes.length===0) return;

    function calculateTotal(){
      let baseCost = 0;
      qa('.service-checkbox:checked').forEach(checkbox => { baseCost += parseInt(checkbox.value); });
      const vehicleType = vehicleSelector.value;
      let vehicleSurcharge = 0;
      switch(vehicleType){ case 'suv': vehicleSurcharge=10; break; case 'truck': vehicleSurcharge=15; break; case 'van': vehicleSurcharge=20; break; case 'luxury': vehicleSurcharge=30; break; default: vehicleSurcharge=0; }
      const baseEl = document.getElementById('base-cost'); const vehEl = document.getElementById('vehicle-surcharge'); const totEl = document.getElementById('total-cost');
      if(baseEl) baseEl.textContent = `€${baseCost}`;
      if(vehEl) vehEl.textContent = `€${vehicleSurcharge}`;
      if(totEl) totEl.textContent = `€${baseCost + vehicleSurcharge}`;
    }

    calcBtn.addEventListener('click', calculateTotal);
    serviceCheckboxes.forEach(ch => ch.addEventListener('change', calculateTotal));
    vehicleSelector.addEventListener('change', calculateTotal);
    calculateTotal();
  }

  /* Giphy search (api-demo.html) */
  function initGiphy(){
    const form = document.getElementById('giphy-form');
    const giphyContainer = document.getElementById('giphy-container');
    const fb = document.getElementById('feedback-msg');
    if(!form || !giphyContainer) return;

    const API_KEY = "8cZOijzXNDVghh9wLWstS2GeXKXoc2i2";

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const searchTerm = form.querySelector('input[name="search-term"]').value;
      const url = `https://api.giphy.com/v1/gifs/search?api_key=${API_KEY}&q=${encodeURIComponent(searchTerm)}&limit=6`;
      try{
        const response = await fetch(url);
        const data = await response.json();
        if (data.data.length > 0) displayGifs(data.data);
        else giphyContainer.innerHTML = `<p>No GIFs found. Please try a different search.</p>`;
      } catch (error) { console.error(error); giphyContainer.innerHTML = `<p>Error fetching GIFs. Check console for details.</p>`; }
    });

    function displayGifs(gifs){ giphyContainer.innerHTML = ""; gifs.forEach(gif => { const card = document.createElement('div'); card.className = "giphy-card"; card.tabIndex = 0; card.setAttribute('role','button'); card.setAttribute('aria-label', gif.title || 'GIF'); card.innerHTML = `
        <img src="${gif.images.fixed_height.url}" alt="${gif.title}">
        <h3>${gif.title}</h3>
      `; card.addEventListener('click', () => { showFeedbackMessage('Feedback received successful'); }); card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showFeedbackMessage('Feedback received successful'); } }); giphyContainer.appendChild(card); }); }

    function showFeedbackMessage(text){ if(!fb) return; fb.textContent = text; fb.classList.remove('hidden'); requestAnimationFrame(()=>{ fb.style.opacity='1'; }); if (window._feedbackTimeout) clearTimeout(window._feedbackTimeout); window._feedbackTimeout = setTimeout(()=>{ fb.style.opacity='0'; setTimeout(()=>fb.classList.add('hidden'),350); },2500); }
  }

  /* Contact Form (about.html) */
  function initContactForm(){
    const form = document.getElementById('contact-form');
    if(!form) return;
    form.addEventListener('submit', function(e){ e.preventDefault(); alert('Thank you for your message! We will respond within 24 hours.'); this.reset(); });
  }

  /* Initialize everything on DOM ready */
  document.addEventListener('DOMContentLoaded', function(){
    initMobileMenu();
    setActiveNav();
    initNavigateBtnHandler();
    attachGlobalClickHandlers();
    initPriceCalculator();
    initGiphy();
    initContactForm();
    updateCartCount();
    renderCart();
    // for accessibility: make "add-to-cart" buttons have a consistent pressed state
    qa('.add-to-cart').forEach(b=>{ b.setAttribute('aria-pressed','false'); });
  });

})();
