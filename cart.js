const API_URL = "https://dummyjson.com/products?limit=100";

const CART_KEY = "marketLaneCart";

const productGrid = document.getElementById("productGrid");
const categoryFilter = document.getElementById("categoryFilter");
const sortFilter = document.getElementById("sortFilter");
const searchInput = document.getElementById("searchInput");
const categoryChips = document.getElementById("categoryChips");

let products = [];

let activeCategory = "all";

let cart = JSON.parse(localStorage.getItem(CART_KEY) || "[]");

const money = amount => {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD"
    }).format(amount);
};

function titleCase(value) {
    return value.replace(/-/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
}



async function loadProducts() {

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Could not fetch products");
        }

        const data = await response.json();

        products = data.products;

        buildCategories();

        renderProducts();

    } catch (error) {

        productGrid.innerHTML = "";

        document.getElementById("loadError").hidden = false;

    }
}



function buildCategories() {

    const categories = [
        ...new Set(products.map(product => product.category))
    ].sort();

    categories.forEach(category => {

        const option = document.createElement("option");

        option.value = category;

        option.textContent = titleCase(category);

        categoryFilter.appendChild(option);

        const chip = document.createElement("button");

        chip.className = "chip";

        chip.dataset.category = category;

        chip.textContent = titleCase(category);

        categoryChips.appendChild(chip);

    });

}



function getVisibleProducts() {

    const query = searchInput.value.trim().toLowerCase();

    let visible = products.filter(product => {

        const matchesCategory =
            activeCategory === "all" ||
            product.category === activeCategory;

        const matchesSearch =
            product.title.toLowerCase().includes(query) ||
            product.description.toLowerCase().includes(query);

        return matchesCategory && matchesSearch;

    });

    if (sortFilter.value === "low") {
        visible.sort((a, b) => a.price - b.price);
    }

    if (sortFilter.value === "high") {
        visible.sort((a, b) => b.price - a.price);
    }

    if (sortFilter.value === "rating") {
        visible.sort((a, b) => b.rating - a.rating);
    }

    return visible;

}



function renderProducts() {

    const visible = getVisibleProducts();

    document.getElementById("resultCount").textContent =
        `${visible.length} lovely finds`;

    if (!visible.length) {

        productGrid.innerHTML =
            '<div class="empty-state">No products found. Try another search.</div>';

        return;
    }

    productGrid.innerHTML = visible.map(product => `

        <article class="product-card">

            <div class="product-image">

                <img
                    src="${product.thumbnail}"
                    alt="${product.title}"
                    loading="lazy"
                >

                ${
                    product.discountPercentage > 10
                    ? '<span class="product-tag">Good find</span>'
                    : ''
                }

                <button
                    class="add-button"
                    data-add="${product.id}"
                    aria-label="Add ${product.title} to bag"
                >
                    +
                </button>

            </div>

            <div class="product-info">

                <span class="product-category">
                    ${titleCase(product.category)}
                </span>

                <div class="product-title-row">

                    <h3 class="product-title">
                        ${product.title}
                    </h3>

                    <span class="product-price">
                        ${money(product.price)}
                    </span>

                </div>

                <div class="product-rating">
                    ★ ${product.rating.toFixed(1)} / 5
                </div>

            </div>

        </article>

    `).join("");

}


function addToCart(id) {

    const existing = cart.find(item => item.id === id);

    if (existing) {

        existing.quantity += 1;

    } else {

        cart.push({
            id: id,
            quantity: 1
        });

    }

    saveCart();

    showToast("Added to your bag");

}



function saveCart() {

    localStorage.setItem(CART_KEY, JSON.stringify(cart));

    renderCart();

}



function changeQuantity(id, change) {

    const item = cart.find(entry => entry.id === id);

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {

        cart = cart.filter(entry => entry.id !== id);

    }

    saveCart();

}



function removeFromCart(id) {

    cart = cart.filter(item => item.id !== id);

    saveCart();

}

// DISPLAY CART

function renderCart() {

    const totalItems = cart.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    document.getElementById("cartCount").textContent = totalItems;

    document.getElementById("drawerCount").textContent =
        `(${totalItems})`;

    const detailedCart = cart.map(item => ({

        ...item,

        product: products.find(
            product => product.id === item.id
        )

    })).filter(item => item.product);

    const cartItems = document.getElementById("cartItems");

    if (!detailedCart.length) {

        cartItems.innerHTML = `
            <div class="cart-empty">
                Your bag is looking a little empty.
                <br>
                Go find something lovely.
            </div>
        `;

    } else {

        cartItems.innerHTML = detailedCart.map(({ id, quantity, product }) => `

            <div class="cart-row">

                <img src="${product.thumbnail}" alt="${product.title}">

                <div>

                    <h3>${product.title}</h3>

                    <span class="row-price">
                        ${money(product.price)}
                    </span>

                    <div class="quantity">

                        <button
                            data-quantity="${id}"
                            data-change="-1"
                        >
                            −
                        </button>

                        <span>${quantity}</span>

                        <button
                            data-quantity="${id}"
                            data-change="1"
                        >
                            +
                        </button>

                    </div>

                </div>

                <button class="remove-item" data-remove="${id}">
                    Remove
                </button>

            </div>

        `).join("");

    }

    const subtotal = detailedCart.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0
    );

    document.getElementById("cartSubtotal").textContent =
        money(subtotal);

}



function openCart() {

    document.body.classList.add("cart-open");

}

function closeCart() {

    document.body.classList.remove("cart-open");

}



let toastTimer;

function showToast(message) {

    const toast = document.getElementById("toast");

    toast.textContent = message;

    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {

        toast.classList.remove("show");

    }, 1900);

}

// EVENT LISTENERS

productGrid.addEventListener("click", event => {

    const button = event.target.closest("[data-add]");

    if (button) {

        addToCart(Number(button.dataset.add));

    }

});

categoryChips.addEventListener("click", event => {

    const chip = event.target.closest("[data-category]");

    if (!chip) return;

    activeCategory = chip.dataset.category;

    categoryFilter.value = activeCategory;

    document.querySelectorAll(".chip").forEach(item => {

        item.classList.toggle("active", item === chip);

    });

    renderProducts();

});

categoryFilter.addEventListener("change", () => {

    activeCategory = categoryFilter.value;

    document.querySelectorAll(".chip").forEach(chip => {

        chip.classList.toggle(
            "active",
            chip.dataset.category === activeCategory
        );

    });

    renderProducts();

});

searchInput.addEventListener("input", renderProducts);

sortFilter.addEventListener("change", renderProducts);

document.getElementById("cartToggle").addEventListener("click", openCart);

document.getElementById("closeCart").addEventListener("click", closeCart);

document.getElementById("drawerBackdrop").addEventListener("click", closeCart);

document.getElementById("cartItems").addEventListener("click", event => {

    const quantityButton = event.target.closest("[data-quantity]");

    const removeButton = event.target.closest("[data-remove]");

    if (quantityButton) {

        changeQuantity(
            Number(quantityButton.dataset.quantity),
            Number(quantityButton.dataset.change)
        );

    }

    if (removeButton) {

        removeFromCart(Number(removeButton.dataset.remove));

    }

});





const checkoutButton = document.getElementById("checkoutButton");

const checkoutForm = document.getElementById("checkoutForm");

checkoutButton.addEventListener("click", () => {

    if (!cart.length) {

        showToast("Your bag is empty");

        return;

    }

    checkoutForm.hidden = false;

    checkoutForm.scrollIntoView({
        behavior: "smooth"
    });

});



document.getElementById("customerForm").addEventListener("submit", function(e) {

    e.preventDefault();

    const customer = {

        name: document.getElementById("customerName").value,

        email: document.getElementById("customerEmail").value,

        phone: document.getElementById("customerPhone").value,

        address: document.getElementById("customerAddress").value,

        city: document.getElementById("customerCity").value,

        state: document.getElementById("customerState").value

    };

    console.log("Customer Details:", customer);

    console.log("Customer Order:", cart);

    showToast("Your order details have been received!");

});



document.querySelectorAll("[data-nav-category]").forEach(link => {

    link.addEventListener("click", () => {

        activeCategory = link.dataset.navCategory;

        categoryFilter.value = activeCategory;

        document.querySelectorAll(".chip").forEach(chip => {

            chip.classList.toggle(
                "active",
                chip.dataset.category === activeCategory
            );

        });

        renderProducts();

    });

});



document.getElementById("year").textContent =
    new Date().getFullYear();



loadProducts();

renderCart();