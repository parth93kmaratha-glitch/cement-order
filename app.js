const PRODUCTS = [
  { id: "1", name: "JSW Cement", image: "https://via.placeholder.com/300x200/2563eb/ffffff?text=JSW+Cement", desc: "Premium OPC cement for general construction" },
  { id: "2", name: "JSW WaterGuard", image: "https://via.placeholder.com/300x200/2563eb/ffffff?text=JSW+WaterGuard", desc: "Water-resistant cement for bathrooms & basements" },
  { id: "3", name: "UltraTech", image: "https://via.placeholder.com/300x200/10b981/ffffff?text=UltraTech", desc: "Popular OPC cement for all RCC work" },
  { id: "4", name: "UltraTech Super", image: "https://via.placeholder.com/300x200/10b981/ffffff?text=UltraTech+Super", desc: "High-strength premium cement" },
  { id: "5", name: "Shree Cement", image: "https://via.placeholder.com/300x200/3b82f6/ffffff?text=Shree+Cement", desc: "Trusted cement for housing projects" },
  { id: "6", name: "Bangur Cement", image: "https://via.placeholder.com/300x200/3b82f6/ffffff?text=Bangur+Cement", desc: "Quality cement for masonry & plastering" },
  { id: "7", name: "Jyoti Keshav Cement", image: "https://via.placeholder.com/300x200/6366f1/ffffff?text=Jyoti+Keshav", desc: "Regional cement for construction" },
];

const SHEET_WEBHOOK_URL = "https://script.google.com/macros/s/AKfycbxt6HKO7CtatxeyKbWitiIcrh_1RMeEcFtX8_Ta9993OYbRdOnegZA881xcriSKrV53/exec";

let employees = JSON.parse(localStorage.getItem("cement_employees") || "[]");
let orders = JSON.parse(localStorage.getItem("cement_orders") || "[]");

const productsEl = document.getElementById("products");
const empListEl = document.getElementById("empList");
const orderEmpSelect = document.getElementById("orderEmp");
const syncStatusEl = document.getElementById("syncStatus");
const toastEl = document.getElementById("toast");

let selectedProduct = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 2000);
}

function renderProducts() {
  productsEl.innerHTML = "";
  if (PRODUCTS.length === 0) {
    productsEl.innerHTML = '<div class="empty">No products added yet.</div>';
    return;
  }
  PRODUCTS.forEach((p) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <img src="${p.image}" alt="${p.name}" loading="lazy">
      <div class="card-body">
        <h3>${p.name}</h3>
        <p>${p.desc}</p>
        <div class="qty">${orders.filter(o => o.productId === p.id).reduce((s, o) => s + o.qty, 0)} bags sold</div>
      </div>
    `;
    card.onclick = () => openProduct(p);
    productsEl.appendChild(card);
  });
}

function renderEmployees() {
  empListEl.innerHTML = "";
  orderEmpSelect.innerHTML = '<option value="">Select employee</option>';
  employees.forEach((e) => {
    const div = document.createElement("div");
    div.style.cssText = "padding:10px 12px;border-bottom:1px solid #f3f4f6;display:flex;justify-content:space-between;align-items:center;";
    div.innerHTML = `<span>${e}</span><button class="btn secondary" style="padding:6px 12px;font-size:12px;" onclick="removeEmployee('${e.replace(/'/g, "\\'")}')">Remove</button>`;
    empListEl.appendChild(div);

    const opt = document.createElement("option");
    opt.value = e;
    opt.textContent = e;
    orderEmpSelect.appendChild(opt);
  });
}

window.removeEmployee = (name) => {
  if (!confirm("Remove " + name + "?")) return;
  employees = employees.filter((e) => e !== name);
  localStorage.setItem("cement_employees", JSON.stringify(employees));
  renderEmployees();
};

function openProduct(p) {
  selectedProduct = p;
  document.getElementById("prodName").textContent = p.name;
  document.getElementById("prodImg").src = p.image;
  document.getElementById("prodImg").alt = p.name;
  document.getElementById("prodDesc").textContent = p.desc;
  document.getElementById("orderEmp").value = "";
  document.getElementById("orderQty").value = 1;
  document.getElementById("orderNote").value = "";
  document.getElementById("prodModal").classList.add("open");
  document.getElementById("overlay").classList.add("open");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("open");
  document.getElementById("overlay").classList.remove("open");
  selectedProduct = null;
}

function placeOrder() {
  if (!selectedProduct) return;
  const emp = document.getElementById("orderEmp").value.trim();
  const qty = parseInt(document.getElementById("orderQty").value, 10) || 1;
  const note = document.getElementById("orderNote").value.trim();
  if (!emp) {
    showToast("Please select an employee");
    return;
  }
  if (qty < 1) {
    showToast("Quantity must be at least 1");
    return;
  }

  const order = {
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
    employee: emp,
    productId: selectedProduct.id,
    product: selectedProduct.name,
    qty,
    note,
    synced: false,
  };

  orders.push(order);
  localStorage.setItem("cement_orders", JSON.stringify(orders));
  renderProducts();
  closeModal("prodModal");
  showToast("Order saved");

  if (navigator.onLine && SHEET_WEBHOOK_URL) {
    syncOrders();
  } else if (!navigator.onLine) {
    showToast("Saved offline - will sync when online");
  }
}

async function syncOrders() {
  const unsynced = orders.filter((o) => !o.synced);
  if (!unsynced.length) {
    syncStatusEl.textContent = "Synced";
    syncStatusEl.style.color = "#10b981";
    return;
  }

  syncStatusEl.textContent = "Syncing...";
  syncStatusEl.style.color = "#f59e0b";

  for (const o of unsynced) {
    try {
      if (SHEET_WEBHOOK_URL) {
        await fetch(SHEET_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(o),
        });
      }
      o.synced = true;
    } catch (err) {
      console.error("Sync failed", err);
      break;
    }
  }

  localStorage.setItem("cement_orders", JSON.stringify(orders));
  renderProducts();

  const stillUnsynced = orders.filter((o) => !o.synced).length;
  syncStatusEl.textContent = stillUnsynced ? `Synced (${stillUnsynced} pending)` : "Synced";
  syncStatusEl.style.color = stillUnsynced ? "#f59e0b" : "#10b981";
}

window.addEventListener("online", syncOrders);

// UI events
document.getElementById("resetBtn").onclick = () => {
  if (confirm("Reset daily data? This clears all orders (local only). Sheet & email records stay.")) {
    orders = [];
    localStorage.setItem("cement_orders", JSON.stringify(orders));
    renderProducts();
    showToast("Daily data reset");
  }
};

document.getElementById("addEmpBtn").onclick = () => {
  document.getElementById("empModal").classList.add("open");
  document.getElementById("overlay").classList.add("open");
  document.getElementById("newEmp").value = "";
  document.getElementById("newEmp").focus();
};

document.getElementById("closeEmp").onclick = () => closeModal("empModal");
document.getElementById("closeProd").onclick = () => closeModal("prodModal");
document.getElementById("cancelOrder").onclick = () => closeModal("prodModal");
document.getElementById("overlay").onclick = () => {
  closeModal("empModal");
  closeModal("prodModal");
};

document.getElementById("saveEmpBtn").onclick = () => {
  const name = document.getElementById("newEmp").value.trim();
  if (!name) return;
  if (employees.includes(name)) {
    showToast("Employee already exists");
    return;
  }
  employees.push(name);
  localStorage.setItem("cement_employees", JSON.stringify(employees));
  renderEmployees();
  closeModal("empModal");
  showToast("Employee added");
};

document.getElementById("placeOrder").onclick = placeOrder;
document.getElementById("syncBtn").onclick = syncOrders;

// Allow Enter to add employee
document.getElementById("newEmp").addEventListener("keypress", (e) => {
  if (e.key === "Enter") document.getElementById("saveEmpBtn").click();
});

// Init
renderProducts();
renderEmployees();

// Handle "Add to Home Screen" install prompt
let deferredPrompt;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredPrompt = e;
  // Optional: show a custom install button later
});
