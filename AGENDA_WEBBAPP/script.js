/*
 * script.js
 *
 * Maneja la lógica de la aplicación: añade, muestra, edita y elimina
 * trabajos y clases. Los datos se almacenan en localStorage para
 * persistencia entre sesiones del navegador.
 */

// Utilidades -----------------------------------------------------------------

// Recupera datos del almacenamiento local, o devuelve un arreglo vacío
function getStoredData(key) {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
}

// Guarda datos en el almacenamiento local
function setStoredData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

// Genera un identificador único simple
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// Ordenar tareas por fecha ascendente
function sortTasks(tasks) {
    return tasks.slice().sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
}

// Ordenar clases por día de la semana según orden español
const diaOrden = {
    'Lunes': 1,
    'Martes': 2,
    'Miércoles': 3,
    'Jueves': 4,
    'Viernes': 5,
    'Sábado': 6,
    'Domingo': 7
};

function sortClasses(clases) {
    return clases.slice().sort((a, b) => diaOrden[a.dia] - diaOrden[b.dia]);
}

// Formatear fecha a un formato legible (p.ej. 2025-08-10 -> 10/08/2025)
function formatDate(dateStr) {
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
}

// Calcula la diferencia de días entre la fecha proporcionada y hoy
function daysUntil(dateStr) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(dateStr);
    target.setHours(0, 0, 0, 0);
    const diffMs = target - today;
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

// Crear un elemento li para una tarea
function createTaskListItem(task) {
    const li = document.createElement('li');
    li.dataset.id = task.id;

    const daysLeft = daysUntil(task.fecha);

    // Asignar clases según la proximidad de la entrega
    if (daysLeft < 0) {
        li.classList.add('due-past');
    } else if (daysLeft === 0) {
        li.classList.add('due-today');
    } else if (daysLeft <= 3) {
        li.classList.add('due-soon');
    }

    const infoDiv = document.createElement('div');
    infoDiv.className = 'item-info';
    infoDiv.innerHTML = `<strong>${task.nombre}</strong><br>Entrega: ${formatDate(task.fecha)} `;

    // Mostrar días restantes
    const badge = document.createElement('span');
    badge.className = 'days-badge';
    if (daysLeft < 0) {
        badge.textContent = 'Vencido';
    } else if (daysLeft === 0) {
        badge.textContent = 'Hoy';
    } else if (daysLeft === 1) {
        badge.textContent = 'Mañana';
    } else {
        badge.textContent = `Faltan ${daysLeft} días`;
    }
    infoDiv.appendChild(document.createElement('br'));
    infoDiv.appendChild(badge);
    li.appendChild(infoDiv);

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'item-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'edit';
    editBtn.textContent = 'Editar';
    editBtn.addEventListener('click', () => openEditDialog('tarea', task));
    actionsDiv.appendChild(editBtn);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete';
    deleteBtn.textContent = 'Eliminar';
    deleteBtn.addEventListener('click', () => deleteItem('tarea', task.id));
    actionsDiv.appendChild(deleteBtn);

    li.appendChild(actionsDiv);
    return li;
}

// Crear un elemento li para una clase
function createClassListItem(clase) {
    const li = document.createElement('li');
    li.dataset.id = clase.id;

    const infoDiv = document.createElement('div');
    infoDiv.className = 'item-info';
    infoDiv.textContent = `${clase.materia} - ${clase.dia} ${clase.hora}`;
    li.appendChild(infoDiv);

    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'item-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'edit';
    editBtn.textContent = 'Editar';
    editBtn.addEventListener('click', () => openEditDialog('clase', clase));
    actionsDiv.appendChild(editBtn);

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete';
    deleteBtn.textContent = 'Eliminar';
    deleteBtn.addEventListener('click', () => deleteItem('clase', clase.id));
    actionsDiv.appendChild(deleteBtn);

    li.appendChild(actionsDiv);
    return li;
}

// Renderiza la lista de tareas aplicando filtro
function renderTasks() {
    const tasks = getStoredData('tareas');
    const sorted = sortTasks(tasks);
    const lista = document.getElementById('lista-tareas');
    lista.innerHTML = '';
    const searchInput = document.getElementById('busqueda-tareas');
    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    sorted
        .filter(task => task.nombre.toLowerCase().includes(query))
        .forEach(task => lista.appendChild(createTaskListItem(task)));
}

// Renderiza la lista de clases aplicando filtro
function renderClasses() {
    const classes = getStoredData('clases');
    const sorted = sortClasses(classes);
    const lista = document.getElementById('lista-clases');
    lista.innerHTML = '';
    const searchInput = document.getElementById('busqueda-clases');
    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    sorted
        .filter(clase => {
            const materia = clase.materia.toLowerCase();
            const dia = clase.dia.toLowerCase();
            const hora = clase.hora.toLowerCase();
            return materia.includes(query) || dia.includes(query) || hora.includes(query);
        })
        .forEach(clase => lista.appendChild(createClassListItem(clase)));
}

// Maneja el envío del formulario de tareas
document.getElementById('tarea-form').addEventListener('submit', function(event) {
    event.preventDefault();
    const nombre = document.getElementById('tarea-nombre').value.trim();
    const fecha = document.getElementById('tarea-fecha').value;
    if (!nombre || !fecha) return;
    const tareas = getStoredData('tareas');
    // Genera un identificador para poder localizar el elemento recién creado
    const newId = generateId();
    tareas.push({ id: newId, nombre, fecha });
    setStoredData('tareas', tareas);
    renderTasks();
    // Resalta el nuevo elemento añadiendo una clase temporal de animación
    const newItemLi = document.querySelector(`#lista-tareas li[data-id="${newId}"]`);
    if (newItemLi) {
        newItemLi.classList.add('new-item');
        setTimeout(() => newItemLi.classList.remove('new-item'), 600);
    }
    // Limpiar formulario
    this.reset();
});

// Maneja el envío del formulario de clases
document.getElementById('clase-form').addEventListener('submit', function(event) {
    event.preventDefault();
    const materia = document.getElementById('clase-materia').value.trim();
    const dia = document.getElementById('clase-dia').value;
    const hora = document.getElementById('clase-hora').value.trim();
    if (!materia || !dia || !hora) return;
    const clases = getStoredData('clases');
    // Genera un identificador para poder localizar el elemento recién creado
    const newId = generateId();
    clases.push({ id: newId, materia, dia, hora });
    setStoredData('clases', clases);
    renderClasses();
    // Resalta el nuevo elemento añadiendo una clase temporal de animación
    const newItemLi = document.querySelector(`#lista-clases li[data-id="${newId}"]`);
    if (newItemLi) {
        newItemLi.classList.add('new-item');
        setTimeout(() => newItemLi.classList.remove('new-item'), 600);
    }
    this.reset();
});

// Función para eliminar item (tarea o clase)
function deleteItem(type, id) {
    if (type === 'tarea') {
        const tareas = getStoredData('tareas').filter(t => t.id !== id);
        setStoredData('tareas', tareas);
        renderTasks();
    } else if (type === 'clase') {
        const clases = getStoredData('clases').filter(c => c.id !== id);
        setStoredData('clases', clases);
        renderClasses();
    }
}

// Abre el diálogo de edición con datos pre-llenados
function openEditDialog(type, item) {
    const dialog = document.getElementById('edit-dialog');
    const editTitle = document.getElementById('edit-title');
    const editContent = document.getElementById('edit-content');
    editContent.innerHTML = '';

    // Crear campos dependiendo del tipo
    if (type === 'tarea') {
        editTitle.textContent = 'Editar Trabajo';
        // Nombre
        const labelNombre = document.createElement('label');
        labelNombre.textContent = 'Nombre del trabajo:';
        const inputNombre = document.createElement('input');
        inputNombre.type = 'text';
        inputNombre.value = item.nombre;
        inputNombre.required = true;
        // Fecha
        const labelFecha = document.createElement('label');
        labelFecha.textContent = 'Fecha de entrega:';
        const inputFecha = document.createElement('input');
        inputFecha.type = 'date';
        inputFecha.value = item.fecha;
        inputFecha.required = true;
        editContent.append(labelNombre, inputNombre, labelFecha, inputFecha);

        dialog.dataset.type = 'tarea';
        dialog.dataset.id = item.id;
        dialog.onsubmit = function(ev) {
            ev.preventDefault();
            const updated = getStoredData('tareas').map(t => {
                if (t.id === item.id) {
                    return { ...t, nombre: inputNombre.value.trim(), fecha: inputFecha.value };
                }
                return t;
            });
            setStoredData('tareas', updated);
            dialog.close();
            renderTasks();
        };
    } else if (type === 'clase') {
        editTitle.textContent = 'Editar Clase';
        const labelMateria = document.createElement('label');
        labelMateria.textContent = 'Materia/Curso:';
        const inputMateria = document.createElement('input');
        inputMateria.type = 'text';
        inputMateria.value = item.materia;
        inputMateria.required = true;
        const labelDia = document.createElement('label');
        labelDia.textContent = 'Día de la semana:';
        const selectDia = document.createElement('select');
        ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'].forEach(d => {
            const opt = document.createElement('option');
            opt.value = d;
            opt.textContent = d;
            if (d === item.dia) opt.selected = true;
            selectDia.appendChild(opt);
        });
        selectDia.required = true;
        const labelHora = document.createElement('label');
        labelHora.textContent = 'Horario (por ejemplo 14:00 - 15:30):';
        const inputHora = document.createElement('input');
        inputHora.type = 'text';
        inputHora.value = item.hora;
        inputHora.required = true;
        editContent.append(labelMateria, inputMateria, labelDia, selectDia, labelHora, inputHora);

        dialog.dataset.type = 'clase';
        dialog.dataset.id = item.id;
        dialog.onsubmit = function(ev) {
            ev.preventDefault();
            const updated = getStoredData('clases').map(c => {
                if (c.id === item.id) {
                    return { ...c, materia: inputMateria.value.trim(), dia: selectDia.value, hora: inputHora.value.trim() };
                }
                return c;
            });
            setStoredData('clases', updated);
            dialog.close();
            renderClasses();
        };
    }

    dialog.showModal();
}

// Cerrar diálogo al cancelar
document.getElementById('cancel-edit').addEventListener('click', function() {
    const dialog = document.getElementById('edit-dialog');
    dialog.close();
});

// Inicialización al cargar la página
window.addEventListener('DOMContentLoaded', () => {
    renderTasks();
    renderClasses();
    // Filtros de búsqueda
    const searchTasksInput = document.getElementById('busqueda-tareas');
    if (searchTasksInput) {
        searchTasksInput.addEventListener('input', () => renderTasks());
    }
    const searchClassesInput = document.getElementById('busqueda-clases');
    if (searchClassesInput) {
        searchClassesInput.addEventListener('input', () => renderClasses());
    }
    // Configurar modo oscuro
    const body = document.body;
    const toggleDark = document.getElementById('toggle-dark');
    const darkPref = localStorage.getItem('agenda_dark_mode');
    if (darkPref === 'true') {
        body.classList.add('dark-mode');
        if (toggleDark) toggleDark.textContent = '☀️';
    }
    if (toggleDark) {
        toggleDark.addEventListener('click', () => {
            body.classList.toggle('dark-mode');
            const isDark = body.classList.contains('dark-mode');
            localStorage.setItem('agenda_dark_mode', isDark);
            toggleDark.textContent = isDark ? '☀️' : '🌙';
        });
    }
});