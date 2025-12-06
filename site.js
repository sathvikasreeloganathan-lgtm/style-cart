// Simple client-side "backend" using localStorage
const PRODUCTS = [
  {id:1,name:'Floral Dress',category:1,price:1499,desc:'Beautiful floral dress'},
  {id:2,name:'Denim Jacket',category:2,price:2499,desc:'Classic denim jacket'},
  {id:3,name:'Sneakers',category:3,price:3499,desc:'Comfort sneakers'},
  {id:4,name:'Sunglasses',category:4,price:799,desc:'Stylish sunglasses'}
];
const CATEGORIES = [
  {id:1,name:'Dresses'},
  {id:2,name:'Outerwear'},
  {id:3,name:'Shoes'},
  {id:4,name:'Accessories'}
];
// utils
const qs = (s)=>document.querySelector(s);
function save(key,val){localStorage.setItem(key,JSON.stringify(val))}
function load(key,def){return JSON.parse(localStorage.getItem(key)||JSON.stringify(def))}
// auth
function updateAuthLinks(){
  const authSpan = qs('#auth-links');
  const user = load('sc_user', null);
  if(user){
    authSpan.innerHTML = `<span>Hi, ${escapeHtml(user.name)}</span> <a href="#" id="logout-btn">Logout</a>`;
    qs('#logout-btn').addEventListener('click',()=>{localStorage.removeItem('sc_user'); location.href='/index.html'});
  } else {
    authSpan.innerHTML = `<a href="/login.html">Login / Signup</a>`;
  }
}
function escapeHtml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')}
// cart
function cartCount(){ const c = load('sc_cart',[]); qs('#cart-count') && (qs('#cart-count').textContent = c.reduce((a,i)=>a+i.qty,0)) }
function addToCart(id){ const cart=load('sc_cart',[]); const p = cart.find(x=>x.id===id); if(p) p.qty++; else cart.push({id: id, qty:1}); save('sc_cart',cart); cartCount(); alert('Added to cart') }
// render product grid on index
function renderHome(){
  const grid = qs('#product-grid');
  if(!grid) return;
  grid.innerHTML = '';
  PRODUCTS.forEach(p=>{
    const el = document.createElement('div'); el.className='card';
    el.innerHTML = `<h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(p.desc)}</p><strong>₹${p.price}</strong><p><a href="/product.html?id=${p.id}">View</a> <button data-id="${p.id}">Add to cart</button></p>`;
    grid.appendChild(el);
  });
  grid.querySelectorAll('button[data-id]').forEach(b=>b.addEventListener('click', e=>addToCart(Number(e.target.dataset.id))));
}
// categories
function renderCategories(){
  const list = qs('#category-list');
  if(!list) return;
  list.innerHTML = '';
  CATEGORIES.forEach(c=>{ const li=document.createElement('li'); li.innerHTML=`<a href="/categories.html?cat=${c.id}">${escapeHtml(c.name)}</a>`; list.appendChild(li) });
}
// product page
function renderProduct(){
  const area = qs('#product-area'); if(!area) return;
  const params = new URLSearchParams(location.search); const id = Number(params.get('id'));
  const p = PRODUCTS.find(x=>x.id===id);
  if(!p){ area.innerHTML='<p>Product not found</p>'; return; }
  area.innerHTML = `<div class="card"><h2>${escapeHtml(p.name)}</h2><p>${escapeHtml(p.desc)}</p><strong>₹${p.price}</strong><p><button id="addcart">Add to cart</button></p></div>`;
  qs('#addcart').addEventListener('click', ()=>addToCart(p.id));
}
// cart page
function renderCart(){
  const area = qs('#cart-area'); if(!area) return;
  const cart = load('sc_cart',[]);
  if(cart.length===0){ area.innerHTML='<p>Your cart is empty</p>'; return; }
  area.innerHTML = '';
  cart.forEach(item=>{
    const p = PRODUCTS.find(x=>x.id===item.id);
    const div = document.createElement('div'); div.className='card';
    div.innerHTML = `<h4>${escapeHtml(p.name)}</h4><p>Qty: ${item.qty} — ₹${p.price*item.qty}</p>`;
    area.appendChild(div);
  });
  qs('#checkout-btn').addEventListener('click', ()=>{
    const user = load('sc_user', null);
    if(!user){ alert('Please login to place order'); location.href='/login.html'; return; }
    // create order
    const orders = load('sc_orders',[]);
    const orderId = Date.now();
    const tracking = 'TRK'+orderId;
    orders.unshift({id: orderId, user: user.email, items: cart, total: cart.reduce((a,i)=>a + (PRODUCTS.find(p=>p.id===i.id).price * i.qty),0), tracking, status:'Processing', created:new Date().toISOString()});
    save('sc_orders', orders);
    save('sc_cart', []); cartCount(); alert('Order placed. Tracking ID: '+tracking); location.href='/orders.html';
  });
}
// login/signup
function bindAuthForms(){
  const login = qs('#login-form'); const signup = qs('#signup-form');
  if(login){
    login.addEventListener('submit', e=>{ e.preventDefault(); const form=new FormData(login); const email=form.get('email'); const pass=form.get('password'); const users = load('sc_users',[]); const u = users.find(x=>x.email===email); if(!u || u.password!==pass){ alert('Invalid credentials'); return; } save('sc_user',{name:u.name,email:u.email}); updateAuthLinks(); location.href='/index.html'; });
  }
  if(signup){
    signup.addEventListener('submit', e=>{ e.preventDefault(); const form=new FormData(signup); const name=form.get('name'); const email=form.get('email'); const pass=form.get('password'); const users = load('sc_users',[]); if(users.find(x=>x.email===email)){ alert('User exists'); return; } users.push({name,email,password:pass}); save('sc_users',users); save('sc_user',{name,email}); updateAuthLinks(); location.href='/index.html'; });
  }
}
// orders page
function renderOrders(){
  const area = qs('#orders-area'); if(!area) return;
  const user = load('sc_user', null);
  if(!user){ area.innerHTML='<p>Please login to see orders</p>'; return; }
  const orders = load('sc_orders',[]).filter(o=>o.user===user.email);
  if(orders.length===0){ area.innerHTML='<p>No orders yet</p>'; return; }
  area.innerHTML = '';
  orders.forEach(o=>{
    const d = document.createElement('div'); d.className='card';
    d.innerHTML = `<strong>Order #${o.id}</strong><p>Total: ₹${o.total}</p><p>Status: ${o.status}</p><p>Tracking: ${o.tracking}</p>`;
    area.appendChild(d);
  });
}
// track form
function bindTrack(){
  const form = qs('#track-form'); if(!form) return;
  form.addEventListener('submit', e=>{ e.preventDefault(); const id = qs('#track-id').value.trim(); const orders = load('sc_orders',[]); const o = orders.find(x=>x.tracking===id); qs('#track-result').innerHTML = o ? `<p>Order #${o.id} — Status: ${o.status}</p>` : '<p>Not found</p>'; });
}
// init
function init(){
  updateAuthLinks(); cartCount(); renderHome(); renderCategories(); renderProduct(); renderCart(); bindAuthForms(); renderOrders(); bindTrack();
}
document.addEventListener('DOMContentLoaded', init);
