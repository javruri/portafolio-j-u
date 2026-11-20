// ===== Menú móvil =====
const toggle = document.querySelector(".nav__toggle");
const links = document.querySelector(".nav__links");

toggle.addEventListener("click", () => {
  const abierto = links.classList.toggle("is-open");
  toggle.setAttribute("aria-expanded", abierto);
});

// Cerrar el menú al elegir una sección
links.querySelectorAll("a").forEach((a) =>
  a.addEventListener("click", () => links.classList.remove("is-open"))
);

// ===== Filtro de proyectos =====
const filtros = document.querySelectorAll(".filter");
const proyectos = document.querySelectorAll(".project");

filtros.forEach((btn) => {
  btn.addEventListener("click", () => {
    filtros.forEach((b) => b.classList.remove("is-active"));
    btn.classList.add("is-active");

    const categoria = btn.dataset.filter;
    proyectos.forEach((p) => {
      const mostrar = categoria === "todos" || p.dataset.cat === categoria;
      p.classList.toggle("is-hidden", !mostrar);
    });
  });
});

// ===== Animación al aparecer en pantalla =====
const animables = document.querySelectorAll(".card, .project, .steps li, .plan");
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

// ===== Formulario de contacto =====
// Si configuraste Formspree (action="https://formspree.io/f/..."), se envía de verdad.
// Si no, solo muestra un mensaje de prueba.
const form = document.getElementById("contact-form");
const estado = form.querySelector(".form__status");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const action = form.getAttribute("action");

  if (!action || action === "#") {
    estado.textContent = "✅ (Modo demo) ¡Gracias! Configura Formspree para recibir mensajes reales.";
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
      ? "✅ ¡Mensaje enviado! Te responderé en menos de 24 horas."
      : "❌ Hubo un problema. Escríbeme directo por correo.";
    if (res.ok) form.reset();
  } catch {
    estado.textContent = "❌ Sin conexión. Inténtalo de nuevo.";
  }
});

// ===== Año automático en el footer =====
document.getElementById("year").textContent = new Date().getFullYear();
