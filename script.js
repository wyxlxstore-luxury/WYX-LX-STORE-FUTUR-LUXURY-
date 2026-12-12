const demoProducts = [
  {id:1,name:"Écouteurs Nova X",category:"TECHNOLOGIE",price:85,icon:"🎧"},
  {id:2,name:"Sneakers Galaxy",category:"MODE & STYLE",price:120,icon:"👟"},
  {id:3,name:"Montre Éclipse",category:"ACCESSOIRES",price:160,icon:"⌚"},
  {id:4,name:"Parfum Étoile",category:"BEAUTÉ",price:95,icon:"🧴"},
  {id:5,name:"Sac Orion",category:"MODE & STYLE",price:110,icon:"👜"},
  {id:6,name:"Lampe Aurora",category:"MAISON",price:70,icon:"💡"}
];
const money = n => `${n.toLocaleString("fr-FR")} HTG`;
const grid = document.getElementById("productGrid");
let cart = [];
function renderProducts(){
  grid.innerHTML = demoProducts.map(p=>`<article class="product-card"><div class="product-visual">${p.icon}</div><div class="product-info"><small>${p.category}</small><h3>${p.name}</h3><div class="product-row"><strong>${money(p.price)}</strong><button class="add-button" data-add="${p.id}">+ AJOUTER</button></div></div></article>`).join("");
}
function renderCart(){
  document.getElementById("cartCount").textContent = cart.reduce((s,p)=>s+p.qty,0);
  document.getElementById("cartItems").innerHTML = cart.length ? cart.map(p=>`<div class="cart-line"><span>${p.name} × ${p.qty}</span><strong>${money(p.price*p.qty)}</strong><button data-remove="${p.id}">Retirer</button></div>`).join("") : '<p class="empty-cart">Votre panier est encore vide.</p>';
  document.getElementById("cartTotal").textContent = money(cart.reduce((s,p)=>s+p.price*p.qty,0));
}
function toast(message){const el=document.getElementById("toast");el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2200)}
grid.addEventListener("click",e=>{const id=Number(e.target.dataset.add);if(!id)return;const p=demoProducts.find(x=>x.id===id);const existing=cart.find(x=>x.id===id);existing?existing.qty++:cart.push({...p,qty:1});renderCart();toast(`${p.name} ajouté au panier`)});
document.getElementById("cartItems").addEventListener("click",e=>{const id=Number(e.target.dataset.remove);if(!id)return;cart=cart.filter(p=>p.id!==id);renderCart()});
const drawer=document.getElementById("cartDrawer"),overlay=document.getElementById("overlay");
function openCart(){drawer.classList.add("open");overlay.classList.add("show");drawer.setAttribute("aria-hidden","false")}
function closeCart(){drawer.classList.remove("open");overlay.classList.remove("show");drawer.setAttribute("aria-hidden","true")}
document.getElementById("cartOpen").addEventListener("click",openCart);
document.getElementById("cartClose").addEventListener("click",closeCart);
overlay.addEventListener("click",closeCart);
document.getElementById("checkout").addEventListener("click",()=>toast("Le paiement sera configuré lors de la prochaine étape."));
renderProducts();renderCart();

// Ambient star field
const canvas=document.getElementById("stars"),ctx=canvas.getContext("2d");let stars=[];
function resize(){canvas.width=innerWidth*devicePixelRatio;canvas.height=innerHeight*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);stars=Array.from({length:Math.min(110,Math.floor(innerWidth/8))},()=>({x:Math.random()*innerWidth,y:Math.random()*innerHeight,r:Math.random()*1.4+.2,a:Math.random(),s:Math.random()*.008+.002}))}
function draw(){ctx.clearRect(0,0,innerWidth,innerHeight);for(const p of stars){p.a+=p.s;if(p.a>1||p.a<.15)p.s*=-1;ctx.fillStyle=`rgba(200,220,255,${p.a})`;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill()}requestAnimationFrame(draw)}
addEventListener("resize",resize);resize();draw();
// Synchronisation automatique temps réel Firebase -> wyxlxstore.workers.dev/boutique
(async function syncWyxBoutiqueFromFirebase() {
  const grid = document.getElementById("product-grid");
  if (!grid) return;

  const ENDPOINT = "https://firestore.googleapis.com/v1/projects/gen-lang-client-0342641444/databases/ai-studio-0f5dfc6c-8f7e-493c-8851-ac2462675dc2/documents:runQuery?key=AIzaSyB4AGDpbJTf3S0Mog9ML2fd9w9uXdAIMtQ";
  const ADMIN_ORIGIN = "https://ais-dev-w7qzpdtz36qvbjqg3n562g-82973506539.us-east1.run.app";

  const categoryToKey = (cat) => {
    const v = String(cat || "").toLowerCase();
    if (v.includes("tech")) return "tech";
    if (v.includes("mode")) return "mode";
    return "accessoires";
  };

  const formatMoney = (cents, currency) => {
    const amount = (Number(cents) || 0) / 100;
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: currency || "EUR",
      minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const escapeHtml = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[c]));

  const resolveImage = (url) => {
    const clean = String(url || "").trim();
    if (!clean) return "";
    if (clean.startsWith("data:") || clean.startsWith("http")) return clean;
    if (clean.startsWith("/")) return ADMIN_ORIGIN + clean;
    return clean;
  };

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "public_products" }],
          where: {
            fieldFilter: {
              field: { fieldPath: "published" },
              op: "EQUAL",
              value: { booleanValue: true },
            },
          },
        },
      }),
    });

    if (!res.ok) return;
    const rows = await res.json();
    const docs = rows
      .filter((r) => r.document && r.document.fields)
      .map((r) => {
        const f = r.document.fields;
        return {
          sku: f.sku?.stringValue || "",
          name: f.name?.stringValue || "",
          category: f.category?.stringValue || "Accessoires",
          priceCents: Number(f.priceCents?.integerValue ?? f.priceCents?.doubleValue ?? 0),
          currency: f.currency?.stringValue || "EUR",
          stock: Number(f.stock?.integerValue ?? f.stock?.doubleValue ?? 0),
          imageUrl: resolveImage(f.imageUrl?.stringValue || ""),
          description: f.description?.stringValue || "",
        };
      });

    if (docs.length === 0) return;

    grid.innerHTML = docs
      .map((item) => {
        const catKey = categoryToKey(item.category);
        const priceLabel = formatMoney(item.priceCents, item.currency);
        const art = item.imageUrl
          ? `<img src="${escapeHtml(item.imageUrl)}" alt="${escapeHtml(item.name)}" style="width:100%;height:190px;object-fit:cover;display:block;border-radius:12px;" />`
          : `<div class="product-art art-cyan"><span class="art-label">${escapeHtml(item.sku)}</span><div class="orb-product">◉</div></div>`;

        return `<article class="product-card" data-category="${escapeHtml(catKey)}" data-name="${escapeHtml(item.name.toLowerCase())}">
          ${art}
          <div class="product-info">
            <span class="product-category">${escapeHtml(item.category.toUpperCase())}</span>
            <h3>${escapeHtml(item.name)}</h3>
            <p class="product-price">${escapeHtml(priceLabel)}</p>
            <button class="btn btn-small add-cart" data-product="${escapeHtml(item.name)}">Ajouter au panier</button>
          </div>
        </article>`;
      })
      .join("");

    // Re-bind add-to-cart and category/search filters for dynamically fetched cards
    const dynamicCards = [...grid.querySelectorAll(".product-card")];
    const searchInput = document.getElementById("product-search");
    let activeCat = document.querySelector("[data-filter].active")?.getAttribute("data-filter") || "all";

    const applyFilter = () => {
      const q = (searchInput?.value || "").toLowerCase();
      dynamicCards.forEach((card) => {
        const okCat = activeCat === "all" || card.dataset.category === activeCat;
        const okText = (card.dataset.name || "").includes(q);
        card.style.display = okCat && okText ? "" : "none";
      });
    };

    searchInput?.addEventListener("input", applyFilter);
    document.querySelectorAll("[data-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCat = btn.getAttribute("data-filter") || "all";
        applyFilter();
      });
    });

    grid.addEventListener("click", (ev) => {
      const btn = ev.target instanceof Element ? ev.target.closest(".add-cart") : null;
      if (!btn) return;
      const productName = btn.getAttribute("data-product");
      if (!productName) return;
      let cart = [];
      try {
        cart = JSON.parse(localStorage.getItem("wyx-cart") || "[]");
      } catch {
        cart = [];
      }
      cart.push(productName);
      localStorage.setItem("wyx-cart", JSON.stringify(cart));
      document.querySelectorAll(".cart-count").forEach((el) => {
        el.textContent = String(cart.length);
      });
      const list = document.getElementById("cart-items");
      if (list) {
        list.innerHTML = cart
          .map((n, idx) => `<li>${escapeHtml(n)} <button class="remove-item" data-index="${idx}" aria-label="Retirer">×</button></li>`)
          .join("");
      }
      const prev = btn.textContent;
      btn.textContent = "Ajouté ✓";
      setTimeout(() => {
        btn.textContent = prev;
      }, 1200);
    });
  } catch (err) {
    console.warn("WYX Firebase sync fallback:", err);
  }
})();
                                                                                                                                                                                    
// Seasonal digital snow
const snow=document.getElementById("snow"); if (snow) for(let i=0;i<32;i++){const f=document.createElement("span");f.className="flake";f.textContent=Math.random()>.5?"✦":"❄";f.style.left=Math.random()*100+"%";f.style.fontSize=(8+Math.random()*12)+"px";f.style.animationDuration=(9+Math.random()*15)+"s";f.style.animationDelay=(-Math.random()*20)+"s";snow.appendChild(f)}
