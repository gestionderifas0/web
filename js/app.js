// Cargar participantes desde localStorage o inicializar array vacío
let participants = loadParticipants();
let editingId = null;

// Elementos DOM
const ticketSelect = document.getElementById('ticket');
const participantForm = document.getElementById('participant-form');
const submitBtn = document.getElementById('submit-btn');
const cancelEditBtn = document.getElementById('cancel-edit');

// Inicializar la aplicación
document.addEventListener('DOMContentLoaded', function() {
    initializeTicketOptions();
    renderParticipants();
    setupEventListeners();
});

// Configurar event listeners
function setupEventListeners() {
    participantForm.addEventListener('submit', handleFormSubmit);
    cancelEditBtn.addEventListener('click', cancelEdit);
    
    document.getElementById('search-btn').addEventListener('click', handleSearch);
    document.getElementById('search-input').addEventListener('input', handleSearchInput);
    document.getElementById('export-csv').addEventListener('click', exportToCSV);
    document.getElementById('clear-all').addEventListener('click', clearAllData);
    
    document.addEventListener('click', handleDocumentClick);
}

// Generar opciones para el select de boletas (1-100)
function initializeTicketOptions() {
    ticketSelect.innerHTML = '<option value="">Selecciona una boleta</option>';
    for (let i = 1; i <= 100; i++) {
        const option = document.createElement('option');
        option.value = i;
        option.textContent = `Boleta ${i}`;
        ticketSelect.appendChild(option);
    }
    updateTicketOptions();
}

// Actualizar opciones de boletas (marcar ocupadas)
function updateTicketOptions() {
    const occupiedTickets = participants.map(p => p.ticket);
    const currentTicket = editingId ? participants.find(p => p.id === editingId)?.ticket : null;
    
    const options = ticketSelect.querySelectorAll('option');
    
    options.forEach(option => {
        if (option.value) {
            const ticketNum = parseInt(option.value);
            
            // Permitir la boleta actual al editar, bloquear las demás ocupadas
            if (occupiedTickets.includes(ticketNum) && ticketNum !== currentTicket) {
                option.disabled = true;
                option.textContent = `Boleta ${ticketNum} (Ocupada)`;
            } else {
                option.disabled = false;
                option.textContent = `Boleta ${ticketNum}`;
            }
        }
    });
    
    // Si estamos editando, asegurar que la boleta actual esté seleccionada
    if (editingId) {
        const currentParticipant = participants.find(p => p.id === editingId);
        if (currentParticipant) {
            ticketSelect.value = currentParticipant.ticket;
        }
    }
}

// Guardar participantes en localStorage
function saveParticipants() {
    localStorage.setItem('raffleParticipants', JSON.stringify(participants));
}

// Cargar participantes desde localStorage
function loadParticipants() {
    const saved = localStorage.getItem('raffleParticipants');
    return saved ? JSON.parse(saved) : [];
}

// Validaciones de formulario
function validateForm(data) {
    const errors = {};
    
    // Validar nombre
    if (!data.name.trim() || data.name.length < 2) {
        errors.name = 'El nombre debe tener al menos 2 caracteres';
    }
    
    // Validar teléfono (formato internacional)
    const phoneRegex = /^[+]?[\d\s\-\(\)]{10,}$/;
    if (!phoneRegex.test(data.phone)) {
        errors.phone = 'Formato de teléfono inválido';
    }
    
    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(data.email)) {
        errors.email = 'Formato de email inválido';
    }
    
    // Validar que la boleta esté en rango
    if (data.ticket < 1 || data.ticket > 100) {
        errors.ticket = 'El número de boleta debe estar entre 1 y 100';
    }
    
    // Validar duplicados
    if (isDuplicateParticipant(data.email, data.phone, data.ticket, editingId)) {
        if (participants.some(p => p.email.toLowerCase() === data.email.toLowerCase() && p.id !== editingId)) {
            errors.email = 'Este email ya está registrado';
        }
        if (participants.some(p => p.phone === data.phone && p.id !== editingId)) {
            errors.phone = 'Este teléfono ya está registrado';
        }
        if (participants.some(p => p.ticket === data.ticket && p.id !== editingId)) {
            errors.ticket = 'Esta boleta ya está asignada';
        }
    }
    
    return errors;
}

// Verificar duplicados
function isDuplicateParticipant(email, phone, ticket, currentId = null) {
    return participants.some(p => 
        p.id !== currentId && (
            p.email.toLowerCase() === email.toLowerCase() ||
            p.phone === phone ||
            p.ticket === ticket
        )
    );
}

// Mostrar errores de validación
function showValidationErrors(errors) {
    // Ocultar todos los errores primero
    document.querySelectorAll('.validation-error').forEach(el => {
        el.style.display = 'none';
    });
    
    // Mostrar errores específicos
    Object.keys(errors).forEach(field => {
        const errorElement = document.getElementById(`${field}-error`);
        if (errorElement) {
            errorElement.textContent = errors[field];
            errorElement.style.display = 'block';
        }
    });
}

// Actualizar estadísticas
function updateStats() {
    document.getElementById('total-participants').textContent = participants.length;
    document.getElementById('sold-tickets').textContent = participants.length;
    document.getElementById('available-tickets').textContent = 100 - participants.length;
}

// Mostrar participantes en la tabla
function renderParticipants(filteredParticipants = null) {
    const tableBody = document.querySelector('#participants-table tbody');
    const dataToRender = filteredParticipants || participants;
    
    tableBody.innerHTML = '';
    
    if (dataToRender.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="5" style="text-align: center;">No hay participantes registrados</td>`;
        tableBody.appendChild(row);
        return;
    }
    
    dataToRender.forEach(participant => {
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${participant.name}</td>
            <td>${participant.phone}</td>
            <td>${participant.email}</td>
            <td>${participant.ticket}</td>
            <td class="actions">
                <button class="btn-edit" data-id="${participant.id}">Editar</button>
                <button class="btn-delete" data-id="${participant.id}">Eliminar</button>
            </td>
        `;
        
        tableBody.appendChild(row);
    });
    
    updateStats();
    updateTicketOptions();
}

// Manejar envío del formulario
function handleFormSubmit(e) {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('name').value,
        phone: document.getElementById('phone').value,
        email: document.getElementById('email').value,
        ticket: parseInt(document.getElementById('ticket').value)
    };
    
    // Validar formulario
    const errors = validateForm(formData);
    if (Object.keys(errors).length > 0) {
        showValidationErrors(errors);
        return;
    }
    
    // Ocultar errores de validación
    document.querySelectorAll('.validation-error').forEach(el => {
        el.style.display = 'none';
    });
    
    if (editingId) {
        // Actualizar participante existente
        updateParticipant(editingId, formData);
    } else {
        // Crear nuevo participante
        createParticipant(formData);
    }
}

// Crear nuevo participante
function createParticipant(data) {
    const newParticipant = {
        id: participants.length > 0 ? Math.max(...participants.map(p => p.id)) + 1 : 1,
        ...data
    };
    
    participants.push(newParticipant);
    saveParticipants();
    renderParticipants();
    showAlert('success', 'Participante registrado exitosamente.');
    participantForm.reset();
}

// Actualizar participante existente
function updateParticipant(id, data) {
    const index = participants.findIndex(p => p.id === id);
    if (index !== -1) {
        participants[index] = { ...participants[index], ...data };
        saveParticipants();
        renderParticipants();
        cancelEdit();
        showAlert('success', 'Participante actualizado exitosamente.');
    }
}

// Cargar datos en el formulario para editar
function loadParticipantToForm(id) {
    const participant = participants.find(p => p.id === id);
    if (participant) {
        document.getElementById('name').value = participant.name;
        document.getElementById('phone').value = participant.phone;
        document.getElementById('email').value = participant.email;
        
        // Cambiar el formulario a modo edición
        editingId = id;
        document.getElementById('form-title').textContent = 'Editar Participante';
        submitBtn.textContent = 'Actualizar Participante';
        cancelEditBtn.style.display = 'block';
        
        // Actualizar las opciones y establecer el valor
        updateTicketOptions();
    }
}

// Cancelar edición
function cancelEdit() {
    editingId = null;
    document.getElementById('form-title').textContent = 'Registrar Participante';
    submitBtn.textContent = 'Registrar Participante';
    cancelEditBtn.style.display = 'none';
    participantForm.reset();
    updateTicketOptions();
}

// Mostrar alertas
function showAlert(type, message) {
    const alert = document.getElementById(`${type}-alert`);
    alert.textContent = message;
    alert.style.display = 'block';
    
    setTimeout(() => {
        alert.style.display = 'none';
    }, 5000);
}

// Manejar búsqueda
function handleSearch() {
    performSearch(document.getElementById('search-input').value);
}

// Manejar búsqueda en tiempo real
function handleSearchInput(e) {
    performSearch(e.target.value);
}

// Realizar búsqueda
function performSearch(term) {
    const searchTerm = term.toLowerCase();
    const filteredParticipants = participants.filter(p => 
        p.name.toLowerCase().includes(searchTerm) || 
        p.email.toLowerCase().includes(searchTerm) ||
        p.phone.includes(searchTerm) ||
        p.ticket.toString().includes(searchTerm)
    );
    
    renderParticipants(filteredParticipants);
}

// Exportar a CSV
function exportToCSV() {
    if (participants.length === 0) {
        showAlert('error', 'No hay datos para exportar');
        return;
    }
    
    const headers = ['Nombre', 'Teléfono', 'Email', 'Boleta'];
    const csvContent = [
        headers.join(','),
        ...participants.map(p => [
            `"${p.name}"`,
            `"${p.phone}"`,
            `"${p.email}"`,
            p.ticket
        ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `participantes-rifa-${new Date().toLocaleDateString('es-MX')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Limpiar todos los datos
function clearAllData() {
    if (confirm('¿Estás seguro de que deseas eliminar todos los participantes? Esta acción no se puede deshacer.')) {
        participants = [];
        saveParticipants();
        renderParticipants();
        cancelEdit();
        showAlert('success', 'Todos los participantes han sido eliminados.');
    }
}

// Manejar clicks en el documento
function handleDocumentClick(e) {
    if (e.target.classList.contains('btn-delete')) {
        const id = parseInt(e.target.getAttribute('data-id'));
        if (confirm('¿Estás seguro de que deseas eliminar este participante?')) {
            participants = participants.filter(p => p.id !== id);
            saveParticipants();
            renderParticipants();
            
            // Si estábamos editando este participante, cancelar edición
            if (editingId === id) {
                cancelEdit();
            }
            
            showAlert('success', 'Participante eliminado exitosamente.');
        }
    }
    
    if (e.target.classList.contains('btn-edit')) {
        const id = parseInt(e.target.getAttribute('data-id'));
        loadParticipantToForm(id);
    }
}