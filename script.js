// Menú móvil
const toggle = document.querySelector(".nav__toggle");
const links = document.querySelector(".nav__links");

toggle.addEventListener("click", () => {
  const abierto = links.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", abierto);
});
links.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => links.classList.remove("is-open"))
);

// Visor de demos: cambia el proyecto que se muestra en el iframe
const frame = document.getElementById("demo-frame");
const pantalla = document.getElementById("demo-screen");
const url = document.getElementById("demo-url");
const tabs = document.querySelectorAll(".player__tabs button");
const fichas = document.querySelectorAll(".player__info .project");

tabs.forEach((tab) =>
  tab.addEventListener("click", () => {
    const n = tab.dataset.demo;
    tabs.forEach((t) => {
      t.classList.toggle("is-active", t === tab);
      t.setAttribute("aria-selected", t === tab);
    });
    fichas.forEach((f) => f.classList.toggle("is-active", f.dataset.demo === n));
    const ficha = document.querySelector(`.player__info .project[data-demo="${n}"]`);
    pantalla.classList.add("is-loading");
    frame.src = ficha.dataset.src;
    url.textContent = "tunombre.dev/" + ficha.dataset.url;
  })
);
frame.addEventListener("load", () => pantalla.classList.remove("is-loading"));

// Botones Escritorio / Celular
document.querySelectorAll(".device button").forEach((btn) =>
  btn.addEventListener("click", () => {
    document.querySelectorAll(".device button").forEach((b) => b.classList.toggle("is-active", b === btn));
    pantalla.classList.toggle("is-mobile", btn.dataset.device === "mobile");
  })
);

// Animación al aparecer en pantalla
const animables = document.querySelectorAll(".player, .services article, .process li");
animables.forEach((el) => el.classList.add("reveal"));

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);
animables.forEach((el) => observer.observe(el));

// Formulario de contacto
// Con Formspree configurado (action="https://formspree.io/f/...") se envía de verdad.
// Sin configurar, solo muestra un mensaje de prueba.
const form = document.getElementById("contact-form");
const estado = form.querySelector(".form__status");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const action = form.getAttribute("action");

  if (!action || action === "#") {
    estado.textContent = "Modo demo: configura Formspree para recibir mensajes reales.";
    form.reset();
    return;
  }

  try {
    const res = await fetch(action, {
      method: "POST",
      body: new FormData(form),
      headers: { Accept: "application/json" },
    });
    estado.textContent = res.ok
      ? "Mensaje enviado. Te respondo en menos de 24 horas."
      : "Hubo un problema. Escríbeme directo por correo.";
    if (res.ok) form.reset();
  } catch {
    estado.textContent = "Sin conexión. Inténtalo de nuevo.";
  }
});

// Año en el footer
document.getElementById("year").textContent = new Date().getFullYear();
