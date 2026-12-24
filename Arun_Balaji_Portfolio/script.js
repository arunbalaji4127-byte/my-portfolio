import * as THREE from "three";

const canvas = document.querySelector("#hero3d");
if (canvas) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 7);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const group = new THREE.Group();
  scene.add(group);

  const geometry = new THREE.IcosahedronGeometry(1.55, 2);
  const wire = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: 0x123b70, wireframe: true, transparent: true, opacity: 0.48
  }));
  group.add(wire);

  const inner = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.08, 1),
    new THREE.MeshBasicMaterial({ color: 0xd6a84b, wireframe: true, transparent: true, opacity: 0.18 })
  );
  group.add(inner);

  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x527aa8, transparent: true, opacity: 0.52, wireframe: true });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.008, 8, 160), ringMaterial);
  ring.rotation.x = 1.05;
  ring.rotation.y = 0.25;
  group.add(ring);

  const points = new THREE.BufferGeometry();
  const positions = [];
  for (let i = 0; i < 260; i++) {
    const radius = 2.1 + Math.random() * 1.15;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions.push(radius * Math.sin(phi) * Math.cos(theta), radius * Math.sin(phi) * Math.sin(theta), radius * Math.cos(phi));
  }
  points.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  const stars = new THREE.Points(points, new THREE.PointsMaterial({ color: 0x8aaed4, size: 0.018, transparent: true, opacity: 0.7 }));
  scene.add(stars);

  const resize = () => {
    const w = canvas.clientWidth || 500, h = canvas.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);
  let pointerX = 0, pointerY = 0;
  canvas.addEventListener("pointermove", e => {
    const rect = canvas.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 0.55;
    pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 0.4;
  });
  const clock = new THREE.Clock();
  const animate = () => {
    const t = clock.getElapsedTime();
    group.rotation.y += (pointerX + Math.sin(t * 0.18) * 0.08 - group.rotation.y) * 0.025;
    group.rotation.x += (-pointerY + Math.cos(t * 0.16) * 0.06 - group.rotation.x) * 0.025;
    wire.rotation.z = t * 0.035;
    inner.rotation.y = -t * 0.07;
    ring.rotation.z = t * 0.04;
    stars.rotation.y = -t * 0.012;
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  };
  animate();
}

const menuToggle = document.querySelector("#menuToggle");
const nav = document.querySelector("#mainNav");
menuToggle?.addEventListener("click", () => nav.classList.toggle("open"));
nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => nav.classList.remove("open")));

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach(b => b.classList.remove("active"));
    button.classList.add("active");
    const filter = button.dataset.filter;
    document.querySelectorAll(".project-card").forEach(card => {
      card.hidden = filter !== "all" && card.dataset.category !== filter;
    });
  });
});

// Certificate uploads are stored in this browser with IndexedDB.
// They are not automatically shared with other visitors or devices.
const dialog = document.querySelector("#certificateDialog");
const form = document.querySelector("#certificateForm");
const grid = document.querySelector("#certificateGrid");
const message = document.querySelector("#formMessage");
const DB_NAME = "ArunbalajiPortfolioDB";
const STORE = "certificates";
const REMOVED_CERTIFICATES_KEY = "ArunbalajiRemovedCertificates";

function getRemovedCertificates() {
  try {
    return new Set(JSON.parse(localStorage.getItem(REMOVED_CERTIFICATES_KEY) || "[]"));
  } catch {
    return new Set();
  }
}

function saveRemovedCertificates(ids) {
  localStorage.setItem(REMOVED_CERTIFICATES_KEY, JSON.stringify([...ids]));
}

const removedCertificates = getRemovedCertificates();
document.querySelectorAll("[data-certificate-id]").forEach(card => {
  if (removedCertificates.has(card.dataset.certificateId)) card.remove();
});

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id", autoIncrement: true });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function dbAction(mode, action) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const store = tx.objectStore(STORE);
    const request = action(store);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
    tx.onerror = () => reject(tx.error);
  });
}
function safeText(value = "") {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function createUploadedCard(item) {
  const card = document.createElement("article");
  card.className = "credential-card user-credential";
  card.dataset.id = item.id;
  const isImage = item.type.startsWith("image/");
  const url = URL.createObjectURL(item.blob);
  const art = isImage
    ? `<div class="credential-art uploaded-art"><img src="${url}" alt="${safeText(item.title)} certificate preview"></div>`
    : `<a class="credential-art uploaded-art pdf-art" href="${url}" target="_blank" rel="noreferrer"><span>PDF CERTIFICATE</span><b>${safeText(item.title)}</b><small>OPEN DOCUMENT ↗</small></a>`;
  card.innerHTML = `${art}
    <div class="credential-copy">
      <div class="credential-meta"><span>ADDED CERTIFICATE</span><span>NEW</span></div>
      <h3>${safeText(item.title)}</h3>
      <p class="issuer-line">${safeText(item.issuer || "Certificate")}</p>
      <p>${safeText(item.description || "Certificate added to my learning portfolio.")}</p>
      <small>${isImage ? "IMAGE CERTIFICATE" : "PDF DOCUMENT"}</small>
      <div class="uploaded-actions"><a href="${url}" target="_blank" rel="noreferrer">View certificate ↗</a><button type="button" data-delete="${item.id}">Remove</button></div>
    </div>`;
  return card;
}
async function renderSavedCertificates() {
  try {
    const items = await dbAction("readonly", store => store.getAll());
    document.querySelectorAll(".user-credential").forEach(card => card.remove());
    items.sort((a,b) => b.id - a.id).forEach(item => grid.prepend(createUploadedCard(item)));
  } catch (error) {
    console.error("Could not load certificates", error);
  }
}
document.querySelector("#openCertificateForm").addEventListener("click", () => {
  form.reset(); message.textContent = ""; dialog.showModal();
});
function closeDialog() { dialog.close(); }
document.querySelector("#closeCertificateForm").addEventListener("click", closeDialog);
document.querySelector("#cancelCertificate").addEventListener("click", closeDialog);
dialog.addEventListener("click", e => { if (e.target === dialog) closeDialog(); });

document.querySelectorAll("[data-remove-certificate]").forEach(button => {
  button.addEventListener("click", () => {
    const id = button.dataset.removeCertificate;
    if (!window.confirm("Remove this certificate from the portfolio?")) return;
    removedCertificates.add(id);
    saveRemovedCertificates(removedCertificates);
    button.closest("[data-certificate-id]").remove();
  });
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  message.textContent = "";
  const file = document.querySelector("#certFile").files[0];
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    message.textContent = "Please choose a file smaller than 8 MB.";
    return;
  }
  const allowed = ["image/png", "image/jpeg", "image/webp", "application/pdf"];
  if (!allowed.includes(file.type)) {
    message.textContent = "Please upload a PNG, JPG, WEBP or PDF file.";
    return;
  }
  const record = {
    title: document.querySelector("#certTitle").value.trim(),
    issuer: document.querySelector("#certIssuer").value.trim(),
    description: document.querySelector("#certDescription").value.trim(),
    fileName: file.name, type: file.type, blob: file, addedAt: Date.now()
  };
  try {
    await dbAction("readwrite", store => store.add(record));
    await renderSavedCertificates();
    closeDialog();
  } catch (error) {
    console.error(error);
    message.textContent = "Could not save this certificate in this browser.";
  }
});
grid.addEventListener("click", async event => {
  const button = event.target.closest("[data-delete]");
  if (!button) return;
  const id = Number(button.dataset.delete);
  if (!window.confirm("Remove this certificate from this browser?")) return;
  await dbAction("readwrite", store => store.delete(id));
  await renderSavedCertificates();
});
renderSavedCertificates();

// Small reveal effect; content remains visible if motion is reduced.
const revealTargets = document.querySelectorAll(".project-card,.credential-card,.detail-block");
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("revealed");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  revealTargets.forEach(el => { el.classList.add("reveal"); observer.observe(el); });
}
