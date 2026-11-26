// Datos de la carta (en un proyecto real vendrían de una API o un CMS)
const menu = {
  cafe: [
    { nombre: "Espresso", desc: "Intenso y aromático", precio: 1800 },
    { nombre: "Cappuccino", desc: "Espresso, leche y espuma", precio: 2800 },
    { nombre: "Flat White", desc: "Doble ristretto y leche sedosa", precio: 3200 },
    { nombre: "Latte Vainilla", desc: "Con jarabe de vainilla natural", precio: 3400 },
    { nombre: "V60 de origen", desc: "Método filtrado, grano del mes", precio: 3800 },
    { nombre: "Mocaccino", desc: "Espresso, chocolate y leche", precio: 3500 },
  ],
  frio: [
    { nombre: "Iced Latte", desc: "Espresso sobre leche fría", precio: 3300 },
    { nombre: "Cold Brew", desc: "Infusionado en frío por 18 horas", precio: 3600 },
    { nombre: "Frappé Caramelo", desc: "Con crema y salsa de caramelo", precio: 3900 },
    { nombre: "Limonada Menta", desc: "Natural y refrescante", precio: 2900 },
  ],
  dulce: [
    { nombre: "Cheesecake frutos rojos", desc: "Receta de la casa", precio: 3500 },
    { nombre: "Croissant mantequilla", desc: "Horneado cada mañana", precio: 2200 },
    { nombre: "Brownie con nueces", desc: "Húmedo y chocolatoso", precio: 2500 },
    { nombre: "Alfajor artesanal", desc: "Manjar y coco", precio: 1500 },
  ],
};

const formatoCLP = (n) => n.toLocaleString("es-CL", { style: "currency", currency: "CLP" });
const lista = document.getElementById("menu-list");

function mostrarMenu(categoria) {
  lista.innerHTML = menu[categoria]
    .map(
      (p) => `
      <div class="item">
        <div>
          <div class="item__name">${p.nombre}</div>
          <div class="item__desc">${p.desc}</div>
        </div>
        <span class="item__dots"></span>
        <span class="item__price">${formatoCLP(p.precio)}</span>
      </div>`
    )
    .join("");
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("is-active"));
    tab.classList.add("is-active");
    mostrarMenu(tab.dataset.cat);
  });
});
mostrarMenu("cafe");

// ¿Está abierto ahora?
// Horarios: [hora apertura, hora cierre] por día (0 = domingo)
const horarios = { 0: [10, 18], 1: [8, 20], 2: [8, 20], 3: [8, 20], 4: [8, 20], 5: [8, 20], 6: [9, 20] };
const ahora = new Date();
const [abre, cierra] = horarios[ahora.getDay()];
const hora = ahora.getHours() + ahora.getMinutes() / 60;
const estado = document.getElementById("open-status");
const abierto = hora >= abre && hora < cierra;
estado.textContent = abierto ? `Abierto · cierra a las ${cierra}:00` : `Cerrado · abre a las ${abre}:00`;
estado.classList.add(abierto ? "is-open" : "is-closed");

// Navegación
const nav = document.querySelector(".nav");
window.addEventListener("scroll", () => nav.classList.toggle("is-scrolled", window.scrollY > 50));

const links = document.querySelector(".nav__links");
const toggle = document.querySelector(".nav__toggle");
toggle.addEventListener("click", () => toggle.setAttribute("aria-expanded", links.classList.toggle("is-open")));
links.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => links.classList.remove("is-open")));

document.getElementById("year").textContent = new Date().getFullYear();
