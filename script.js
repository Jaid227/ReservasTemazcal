// ======================== CONFIGURACIÓN ========================
const WHATSAPP_NUMBER = "5591461227";
const ADMIN_PASSWORD = "Temazcal227";
const MAX_CAPACITY = 10;

// Paquetes de Temazcal
const PACKAGES_DATA = [
    {
        id: 0,
        name: "🔥 Temazcal Tradicional",
        description: "Ceremonia ancestral de purificación con hierbas medicinales.",
        duration: "2 horas",
        price: "$800 MXN",
        image: "https://images.unsplash.com/photo-1545205597-3d9d02c29597?w=400&h=300&fit=crop",
        reservations: [] // { name, phone, email, status: "pending" or "confirmed" }
    },
    {
        id: 1,
        name: "🌿 Temazcal + Masaje",
        description: "Temazcal seguido de masaje relajante con aceites esenciales.",
        duration: "3 horas",
        price: "$1,200 MXN",
        image: "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=400&h=300&fit=crop",
        reservations: []
    },
    {
        id: 2,
        name: "✨ Temazcal Grupal",
        description: "Experiencia compartida para hasta 4 personas. Incluye té de hierbas.",
        duration: "2.5 horas",
        price: "$2,500 MXN (grupo)",
        image: "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=400&h=300&fit=crop",
        reservations: []
    },
    {
        id: 3,
        name: "🧘‍♀️ Temazcal + Meditación",
        description: "Ceremonia guiada con meditación y sanación energética.",
        duration: "3 horas",
        price: "$950 MXN",
        image: "https://images.unsplash.com/photo-1545389336-cf090694435e?w=400&h=300&fit=crop",
        reservations: []
    }
];

const STORAGE_KEY = "temazcal_reservations";

// Estado global
let packagesState = [];

// Referencias DOM
let currentSelectedPackage = null;

// Elementos
const welcomeScreen = document.getElementById("welcomeScreen");
const packagesScreen = document.getElementById("packagesScreen");
const adminScreen = document.getElementById("adminScreen");
const packagesContainer = document.getElementById("packagesContainer");
const adminPackagesContainer = document.getElementById("adminPackagesContainer");
const reservationModal = document.getElementById("reservationModal");
const confirmUserModal = document.getElementById("confirmUserModal");
const toast = document.getElementById("toastMessage");

// ======================== FUNCIONES PRINCIPALES ========================

// Cargar datos desde localStorage
function loadData() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            packagesState = parsed;
        } catch(e) {
            initDefaultState();
        }
    } else {
        initDefaultState();
    }
}

function initDefaultState() {
    packagesState = JSON.parse(JSON.stringify(PACKAGES_DATA));
    saveData();
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(packagesState));
}

// Mostrar toast
function showToast(message, isError = false) {
    toast.textContent = message;
    toast.style.background = isError ? "#dc2626" : "#059669";
    toast.style.display = "block";
    setTimeout(() => {
        toast.style.display = "none";
    }, 3000);
}

// Contar reservas confirmadas por paquete
function getConfirmedCount(packageReservations) {
    return packageReservations.filter(r => r.status === "confirmed").length;
}

// Verificar si hay cupo disponible
function hasAvailableSpots(packageReservations) {
    return getConfirmedCount(packageReservations) < MAX_CAPACITY;
}

// Renderizar paquetes para clientes
function renderPackagesClient() {
    packagesContainer.innerHTML = "";
    
    packagesState.forEach(pkg => {
        const confirmedCount = getConfirmedCount(pkg.reservations);
        const availableSpots = MAX_CAPACITY - confirmedCount;
        const isFull = availableSpots === 0;
        
        const card = document.createElement("div");
        card.className = "package-card";
        
        const img = document.createElement("img");
        img.src = pkg.image;
        img.alt = pkg.name;
        img.className = "package-image";
        img.onerror = () => { img.src = "https://placehold.co/400x300?text=Temazcal"; };
        
        const infoDiv = document.createElement("div");
        infoDiv.className = "package-info";
        
        infoDiv.innerHTML = `
            <div class="package-title">${pkg.name}</div>
            <div class="package-desc">${pkg.description}</div>
            <div class="package-details">⏱️ ${pkg.duration} | 💰 ${pkg.price}</div>
            <span class="capacity-badge ${isFull ? 'capacity-full' : 'capacity-available'}">
                ${isFull ? '❌ Cupo lleno' : `🎟️ ${availableSpots} lugares disponibles`}
            </span>
            <button class="btn-reserve ${isFull ? 'disabled' : ''}" data-id="${pkg.id}" ${isFull ? 'disabled' : ''}>
                ${isFull ? 'Sin disponibilidad' : '📝 Reservar ahora'}
            </button>
        `;
        
        card.appendChild(img);
        card.appendChild(infoDiv);
        packagesContainer.appendChild(card);
    });
    
    // Agregar eventos a botones de reserva
    document.querySelectorAll('.btn-reserve:not(.disabled)').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const packageId = parseInt(btn.getAttribute('data-id'));
            openReservationModal(packageId);
        });
    });
}

// Abrir modal de reserva
function openReservationModal(packageId) {
    const pkg = packagesState.find(p => p.id === packageId);
    if (!pkg) return;
    
    if (!hasAvailableSpots(pkg.reservations)) {
        showToast("❌ Lo sentimos, ya no hay cupo disponible para este paquete", true);
        return;
    }
    
    currentSelectedPackage = pkg;
    
    document.getElementById("modalPackageTitle").innerHTML = `📝 Reservar: ${pkg.name}`;
    document.getElementById("modalPackageInfo").innerHTML = `
        <strong>⏱️ Duración:</strong> ${pkg.duration}<br>
        <strong>💰 Precio:</strong> ${pkg.price}<br>
        <strong>🎟️ Lugares disponibles:</strong> ${MAX_CAPACITY - getConfirmedCount(pkg.reservations)}
    `;
    
    document.getElementById("reservationName").value = "";
    document.getElementById("reservationPhone").value = "";
    document.getElementById("reservationEmail").value = "";
    
    reservationModal.style.display = "flex";
}

// Enviar reserva por WhatsApp
function sendReservation() {
    const name = document.getElementById("reservationName").value.trim();
    const phone = document.getElementById("reservationPhone").value.trim();
    const email = document.getElementById("reservationEmail").value.trim();
    
    if (!name || !phone) {
        showToast("⚠️ Por favor, completa tu nombre y teléfono", true);
        return;
    }
    
    if (!/^\d{10,}$/.test(phone.replace(/\D/g, ''))) {
        showToast("⚠️ Ingresa un número de teléfono válido (10 dígitos)", true);
        return;
    }
    
    const message = `*NUEVA RESERVA DE TEMAZCAL*%0A%0A` +
        `📦 *Paquete:* ${currentSelectedPackage.name}%0A` +
        `👤 *Nombre:* ${name}%0A` +
        `📱 *Teléfono:* ${phone}%0A` +
        `${email ? `📧 *Correo:* ${email}%0A` : ''}` +
        `⏱️ *Duración:* ${currentSelectedPackage.duration}%0A` +
        `💰 *Precio:* ${currentSelectedPackage.price}%0A` +
        `🕐 *Estado:* Pendiente de confirmación%0A%0A` +
        `🔐 El administrador debe ingresar con contraseña "${ADMIN_PASSWORD}" para confirmar esta reserva.`;
    
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${message}`;
    window.open(url, "_blank");
    
    // Guardar la solicitud pendiente en localStorage (sin confirmar)
    const pendingReservation = {
        name: name,
        phone: phone,
        email: email,
        packageId: currentSelectedPackage.id,
        packageName: currentSelectedPackage.name,
        timestamp: new Date().toISOString(),
        status: "pending"
    };
    
    // Verificar si ya existe una reserva pendiente o confirmada para evitar duplicados inmediatos
    const existingPending = currentSelectedPackage.reservations.find(r => r.phone === phone && r.status === "pending");
    const existingConfirmed = currentSelectedPackage.reservations.find(r => r.phone === phone && r.status === "confirmed");
    
    if (existingPending) {
        showToast("⚠️ Ya tienes una reserva pendiente para este paquete", true);
    } else if (existingConfirmed) {
        showToast("✅ Ya tienes una reserva confirmada para este paquete", true);
    } else {
        currentSelectedPackage.reservations.push(pendingReservation);
        saveData();
        showToast("✅ Solicitud enviada! El administrador confirmará tu reserva pronto.");
    }
    
    reservationModal.style.display = "none";
}

// Renderizar panel de administrador
function renderAdminPanel() {
    adminPackagesContainer.innerHTML = "";
    
    let totalConfirmed = 0;
    
    packagesState.forEach(pkg => {
        const confirmedCount = getConfirmedCount(pkg.reservations);
        totalConfirmed += confirmedCount;
        const availableSpots = MAX_CAPACITY - confirmedCount;
        
        const card = document.createElement("div");
        card.className = "package-card";
        
        const img = document.createElement("img");
        img.src = pkg.image;
        img.alt = pkg.name;
        img.className = "package-image";
        img.onerror = () => { img.src = "https://placehold.co/400x300?text=Temazcal"; };
        
        const infoDiv = document.createElement("div");
        infoDiv.className = "package-info";
        
        infoDiv.innerHTML = `
            <div class="package-title">${pkg.name}</div>
            <div class="package-desc">${pkg.description}</div>
            <div class="package-details">⏱️ ${pkg.duration} | 💰 ${pkg.price}</div>
            <span class="capacity-badge ${availableSpots === 0 ? 'capacity-full' : 'capacity-available'}">
                📊 Confirmados: ${confirmedCount}/${MAX_CAPACITY} | 🎟️ Libres: ${availableSpots}
            </span>
            <div class="reservations-list">
                <div class="reservations-title">📋 Solicitudes:</div>
        `;
        
        if (pkg.reservations.length === 0) {
            infoDiv.innerHTML += `<div style="color:#999; font-size:0.75rem;">Sin reservas aún</div>`;
        } else {
            pkg.reservations.forEach((res, idx) => {
                const statusText = res.status === "confirmed" ? "✅ Confirmado" : "⏳ Pendiente";
                const statusClass = res.status === "confirmed" ? "confirmed" : "pending";
                infoDiv.innerHTML += `
                    <div class="reservation-item">
                        <div class="reservation-name">${res.name}</div>
                        <div class="reservation-phone">📞 ${res.phone}</div>
                        <div style="font-size:0.7rem; color:${res.status === 'confirmed' ? '#059669' : '#f59e0b'}">${statusText}</div>
                        <button class="admin-confirm-btn ${statusClass}" data-pkg="${pkg.id}" data-res-idx="${idx}" ${res.status === "confirmed" ? 'disabled' : ''}>
                            ${res.status === "confirmed" ? "✓ Confirmado" : "✓ Confirmar reserva"}
                        </button>
                    </div>
                `;
            });
        }
        
        infoDiv.innerHTML += `</div>`;
        card.appendChild(img);
        card.appendChild(infoDiv);
        adminPackagesContainer.appendChild(card);
    });
    
    // Actualizar estadísticas
    document.getElementById("confirmedCount").innerText = totalConfirmed;
    document.getElementById("availableSpots").innerText = (MAX_CAPACITY * packagesState.length) - totalConfirmed;
    document.getElementById("totalCapacity").innerText = MAX_CAPACITY * packagesState.length;
    
    // Agregar eventos a botones de confirmación
    document.querySelectorAll('.admin-confirm-btn:not(:disabled)').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const packageId = parseInt(btn.getAttribute('data-pkg'));
            const reservationIdx = parseInt(btn.getAttribute('data-res-idx'));
            confirmReservation(packageId, reservationIdx);
        });
    });
}

// Confirmar reserva desde el panel admin
function confirmReservation(packageId, reservationIdx) {
    const pkg = packagesState.find(p => p.id === packageId);
    if (!pkg) return;
    
    const reservation = pkg.reservations[reservationIdx];
    if (!reservation || reservation.status === "confirmed") return;
    
    // Verificar cupo antes de confirmar
    const confirmedCount = getConfirmedCount(pkg.reservations);
    if (confirmedCount >= MAX_CAPACITY) {
        showToast(`❌ No hay cupo disponible en ${pkg.name}. Máximo ${MAX_CAPACITY} personas.`, true);
        return;
    }
    
    // Mostrar modal de confirmación
    document.getElementById("confirmUserInfo").innerHTML = `
        <p><strong>📦 Paquete:</strong> ${pkg.name}</p>
        <p><strong>👤 Nombre:</strong> ${reservation.name}</p>
        <p><strong>📱 Teléfono:</strong> ${reservation.phone}</p>
        ${reservation.email ? `<p><strong>📧 Correo:</strong> ${reservation.email}</p>` : ''}
        <p><strong>📅 Solicitud:</strong> ${new Date(reservation.timestamp).toLocaleString()}</p>
    `;
    
    confirmUserModal.style.display = "flex";
    
    const confirmBtn = document.getElementById("confirmReservationBtn");
    const cancelBtn = document.getElementById("cancelConfirmBtn");
    const closeBtn = document.querySelector(".close-confirm-modal");
    
    const confirmHandler = () => {
        reservation.status = "confirmed";
        saveData();
        renderAdminPanel();
        renderPackagesClient(); // Actualizar vista cliente también
        showToast(`✅ Reserva confirmada para ${reservation.name} en ${pkg.name}`);
        confirmUserModal.style.display = "none";
        cleanup();
    };
    
    const cancelHandler = () => {
        confirmUserModal.style.display = "none";
        cleanup();
    };
    
    const cleanup = () => {
        confirmBtn.removeEventListener("click", confirmHandler);
        cancelBtn.removeEventListener("click", cancelHandler);
        if (closeBtn) closeBtn.removeEventListener("click", cancelHandler);
    };
    
    confirmBtn.addEventListener("click", confirmHandler);
    cancelBtn.addEventListener("click", cancelHandler);
    if (closeBtn) closeBtn.addEventListener("click", cancelHandler);
}

// ======================== NAVEGACIÓN ========================
function showScreen(screenName) {
    welcomeScreen.classList.remove("active");
    packagesScreen.classList.remove("active");
    adminScreen.classList.remove("active");
    
    if (screenName === "welcome") welcomeScreen.classList.add("active");
    else if (screenName === "packages") {
        renderPackagesClient();
        packagesScreen.classList.add("active");
    }
    else if (screenName === "admin") {
        renderAdminPanel();
        adminScreen.classList.add("active");
    }
}

// ======================== INICIALIZACIÓN ========================
function init() {
    loadData();
    renderPackagesClient();
    
    // Eventos de navegación
    document.getElementById("packagesBtn").addEventListener("click", () => showScreen("packages"));
    document.getElementById("backToWelcomeFromPackages").addEventListener("click", () => showScreen("welcome"));
    document.getElementById("backToWelcomeFromAdmin").addEventListener("click", () => showScreen("welcome"));
    
    // Admin login
    const continueAdmin = document.getElementById("continueAdminBtn");
    const adminPassInput = document.getElementById("adminPassword");
    
    continueAdmin.addEventListener("click", () => {
        if (adminPassInput.value.trim() === ADMIN_PASSWORD) {
            renderAdminPanel();
            showScreen("admin");
            adminPassInput.value = "";
        } else {
            showToast("❌ Contraseña incorrecta", true);
        }
    });
    
    adminPassInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") continueAdmin.click();
    });
    
    // Botón actualizar admin
    document.getElementById("refreshAdminBtn").addEventListener("click", () => {
        renderAdminPanel();
        renderPackagesClient();
        showToast("🔄 Datos actualizados");
    });
    
    // Modal reserva - cerrar
    const closeModal = document.querySelector(".close-modal");
    closeModal.addEventListener("click", () => {
        reservationModal.style.display = "none";
    });
    
    window.addEventListener("click", (e) => {
        if (e.target === reservationModal) reservationModal.style.display = "none";
        if (e.target === confirmUserModal) confirmUserModal.style.display = "none";
    });
    
    // Botón enviar reserva
    document.getElementById("sendReservationBtn").addEventListener("click", sendReservation);
}

document.addEventListener("DOMContentLoaded", init);