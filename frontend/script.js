// ПОДКЛЮЧЕНИЕ К БЭК
const API_URL = 'http://localhost:3000';
let tasks = [];

// настройки пагинации и фильтрации
let currentFilter = 'all';
let currentPage = 1;
const tasksPerPage = 5;

// дом элементы
const taskInput = document.getElementById('taskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const selectAllCheckbox = document.getElementById('selectAllCheckbox');
const deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const pagination = document.getElementById('pagination');
const tabs = document.querySelectorAll('.tab');

// счестчики вкладок
const allCounter = document.getElementById('allCounter');
const activeCounter = document.getElementById('activeCounter');
const completedCounter = document.getElementById('completedCounter');

// счетчики статистики
const statAllCounter = document.getElementById('statAllCounter');
const statActiveCounter = document.getElementById('statActiveCounter');
const statCompletedCounter = document.getElementById('statCompletedCounter');

// "клик" на карточки
const statAll = document.getElementById('statAll');
const statActive = document.getElementById('statActive');
const statCompleted = document.getElementById('statCompleted');


// РАБОТА С СЕРВЕРОМ
// получение задач для текущей стр
async function fetchTasksFromServer() {
    try {
        const url = `${API_URL}/tasks?filter=${currentFilter}&page=${currentPage}&limit=${tasksPerPage}`;
        console.log('Загружаем задачи:', url);
        
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.error) {
            console.error('Ошибка сервера:', data.error);
            return [];
        }
        
        // сортировка новых задач
        data.sort((a, b) => b.id - a.id);
        
        console.log(`Получено ${data.length} задач для страницы ${currentPage}`);
        return data;
    } catch (error) {
        console.error('Ошибка при получении задач:', error);
        return [];
    }
}

// получение задач для счетчиков
async function fetchAllTasksForCounters() {
    try {
        const response = await fetch(`${API_URL}/tasks?filter=all&page=1&limit=1000`);
        const data = await response.json();
        
        if (data.error) {
            console.error('Ошибка сервера:', data.error);
            return [];
        }
        
        return data;
    } catch (error) {
        console.error('Ошибка при получении задач:', error);
        return [];
    }
}

// получение задач для пагинации
async function fetchAllTasksForCurrentFilter() {
    try {
        const response = await fetch(`${API_URL}/tasks?filter=${currentFilter}&page=1&limit=1000`);
        const data = await response.json();
        
        if (data.error) {
            console.error('Ошибка сервера:', data.error);
            return [];
        }
        
        data.sort((a, b) => b.id - a.id);
        
        return data;
    } catch (error) {
        console.error('Ошибка при получении задач:', error);
        return [];
    }
}

// создание новой задачи
async function createTaskOnServer(text) {
    try {
        const response = await fetch(`${API_URL}/tasks`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                text: text,
                completed: false
            })
        });
        
        const data = await response.json();
        
        if (data.error) {
            console.error('Ошибка сервера:', data.error);
            return null;
        }
        
        return data;
    } catch (error) {
        console.error('Ошибка при создании задачи:', error);
        return null;
    }
}

// обновление статуса или текста задачи
async function updateTaskOnServer(taskId, updates) {
    try {
        const response = await fetch(`${API_URL}/tasks/${taskId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updates)
        });
        
        const data = await response.json();
        
        if (data.error) {
            console.error('Ошибка сервера:', data.error);
            return null;
        }
        
        return data;
    } catch (error) {
        console.error('Ошибка при обновлении задачи:', error);
        return null;
    }
}

// удаление одной задачи
async function deleteTaskOnServer(taskId) {
    try {
        const response = await fetch(`${API_URL}/tasks/${taskId}`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.error) {
            console.error('Ошибка сервера:', data.error);
            return false;
        }
        
        return true;
    } catch (error) {
        console.error('Ошибка при удалении задачи:', error);
        return false;
    }
}

// удаление выполненных задач
async function deleteCompletedTasksOnServer() {
    try {
        const response = await fetch(`${API_URL}/tasks/completed/all`, {
            method: 'DELETE'
        });
        
        const data = await response.json();
        
        if (data.error) {
            console.error('Ошибка сервера:', data.error);
            return false;
        }
        
        return true;
    } catch (error) {
        console.error('Ошибка при удалении выполненных задач:', error);
        return false;
    }
}

// ИНТЕРФЕЙС
// обновление счетчиков
async function updateCounters() {
    const allTasks = await fetchAllTasksForCounters();
    
    const allTasksCount = allTasks.length;
    const activeTasksCount = allTasks.filter(task => !task.completed).length;
    const completedTasksCount = allTasks.filter(task => task.completed).length;
    
    // счетчики во вкладках
    if (allCounter) allCounter.textContent = allTasksCount;
    if (activeCounter) activeCounter.textContent = activeTasksCount;
    if (completedCounter) completedCounter.textContent = completedTasksCount;
    
    // счетчики в карточках
    if (statAllCounter) statAllCounter.textContent = allTasksCount;
    if (statActiveCounter) statActiveCounter.textContent = activeTasksCount;
    if (statCompletedCounter) statCompletedCounter.textContent = completedTasksCount;
}

// обновление пагинации
async function updatePagination() {
    const allFilteredTasks = await fetchAllTasksForCurrentFilter();
    const totalTasksCount = allFilteredTasks.length;
    const totalPages = Math.ceil(totalTasksCount / tasksPerPage);
    
    console.log(`Пагинация: всего ${totalTasksCount} задач, ${totalPages} страниц`);
    
    pagination.innerHTML = '';
    
    if (totalPages <= 1) {
        return;
    }
    
    // кнопка назад
    const prevButton = document.createElement('button');
    prevButton.innerHTML = '←';
    prevButton.className = 'page-btn';
    prevButton.disabled = currentPage === 1;
    prevButton.addEventListener('click', async () => {
        if (currentPage > 1) {
            currentPage--;
            await updateUI();
        }
    });
    pagination.appendChild(prevButton);
    
    // кнопки с номерами стр
    for (let i = 1; i <= totalPages; i++) {
        const pageButton = document.createElement('button');
        pageButton.textContent = i;
        pageButton.className = `page-btn ${i === currentPage ? 'active' : ''}`;
        pageButton.addEventListener('click', async () => {
            currentPage = i;
            await updateUI();
        });
        pagination.appendChild(pageButton);
    }
    
    // кнопка вперед
    const nextButton = document.createElement('button');
    nextButton.innerHTML = '→';
    nextButton.className = 'page-btn';
    nextButton.disabled = currentPage === totalPages;
    nextButton.addEventListener('click', async () => {
        if (currentPage < totalPages) {
            currentPage++;
            await updateUI();
        }
    });
    pagination.appendChild(nextButton);
    
    // инф о текущей стр
    const pageInfo = document.createElement('div');
    pageInfo.className = 'page-info';
    pageInfo.textContent = `${currentPage} / ${totalPages}`;
    pagination.appendChild(pageInfo);
}

// добавление новой задачи
async function addTask() {
    const text = taskInput.value.trim();
    
    if (text === '') {
        return;
    }
    
    const newTask = await createTaskOnServer(text);
    
    if (newTask) {
        taskInput.value = '';
        taskInput.focus();
        currentPage = 1;
        await updateUI();
    }
}

// переключение статуса
async function toggleTaskCompletion(taskId) {
    const task = tasks.find(t => t.id === taskId);
    
    if (task) {
        await updateTaskOnServer(taskId, {
            text: task.text,
            completed: !task.completed
        });
        await updateUI();
    }
}

// удаление 1 задачи
async function deleteTask(taskId) {
    const success = await deleteTaskOnServer(taskId);
    
    if (success) {
        if (tasks.length === 1 && currentPage > 1) {
            currentPage--;
        }
        await updateUI();
    }
}

// удаление всех хадач
async function deleteSelectedTasks() {
    const success = await deleteCompletedTasksOnServer();
    
    if (success) {
        selectAllCheckbox.checked = false;
        if (tasks.length === 0 && currentPage > 1) {
            currentPage--;
        }
        await updateUI();
    }
}

// кнопка выбрать все задачи
async function toggleSelectAll() {
    if (tasks.length === 0) return;
    
    const allCompleted = tasks.every(task => task.completed);
    
    for (const task of tasks) {
        await updateTaskOnServer(task.id, {
            text: task.text,
            completed: !allCompleted
        });
    }
    
    await updateUI();
}

// переключение вкладок
async function setActiveTab(filter) {
    currentFilter = filter;
    currentPage = 1;
    
    tabs.forEach(tab => {
        if (tab.dataset.filter === filter) {
            tab.classList.add('active');
        } else {
            tab.classList.remove('active');
        }
    });
    
    await updateUI();
}

// редактирование текста
async function editTask(taskId, newText) {
    const task = tasks.find(t => t.id === taskId);
    
    if (task) {
        await updateTaskOnServer(taskId, {
            text: newText,
            completed: task.completed
        });
        await updateUI();
    }
}

// обновление интерфейса целиком
async function updateUI() {
    console.log('Обновляем UI...');
    
    await updateCounters();
    
    const allTasksForFilter = await fetchAllTasksForCurrentFilter();
    allTasksForFilter.sort((a, b) => b.id - a.id);
    
    const startIndex = (currentPage - 1) * tasksPerPage;
    const endIndex = startIndex + tasksPerPage;
    tasks = allTasksForFilter.slice(startIndex, endIndex);
    
    const totalPages = Math.ceil(allTasksForFilter.length / tasksPerPage);
    await updatePaginationWithTotal(totalPages);
    
    taskList.innerHTML = '';
    
    if (tasks.length === 0) {
        emptyState.style.display = 'block';
    } else {
        emptyState.style.display = 'none';
        
        tasks.forEach(task => {
            const taskElement = createTaskElement(task);
            taskList.appendChild(taskElement);
        });
    }
    
    if (tasks.length === 0) {
        selectAllCheckbox.checked = false;
        selectAllCheckbox.disabled = true;
    } else {
        selectAllCheckbox.disabled = false;
        selectAllCheckbox.checked = tasks.every(task => task.completed);
    }
    
    console.log(`UI обновлен: ${tasks.length} задач на странице ${currentPage}`);
}

// пагинация
async function updatePaginationWithTotal(totalPages) {
    pagination.innerHTML = '';
    
    if (totalPages <= 1) {
        return;
    }
    
    // кнопка назад
    const prevButton = document.createElement('button');
    prevButton.innerHTML = '←';
    prevButton.className = 'page-btn';
    prevButton.disabled = currentPage === 1;
    prevButton.addEventListener('click', async () => {
        if (currentPage > 1) {
            currentPage--;
            await updateUI();
        }
    });
    pagination.appendChild(prevButton);
    
    // кнопка с номерами стр
    for (let i = 1; i <= totalPages; i++) {
        const pageButton = document.createElement('button');
        pageButton.textContent = i;
        pageButton.className = `page-btn ${i === currentPage ? 'active' : ''}`;
        pageButton.addEventListener('click', async () => {
            currentPage = i;
            await updateUI();
        });
        pagination.appendChild(pageButton);
    }
    
    // кнопка вперед
    const nextButton = document.createElement('button');
    nextButton.innerHTML = '→';
    nextButton.className = 'page-btn';
    nextButton.disabled = currentPage === totalPages;
    nextButton.addEventListener('click', async () => {
        if (currentPage < totalPages) {
            currentPage++;
            await updateUI();
        }
    });
    pagination.appendChild(nextButton);
    
    // инф о стр
    const pageInfo = document.createElement('div');
    pageInfo.className = 'page-info';
    pageInfo.textContent = `${currentPage} / ${totalPages}`;
    pagination.appendChild(pageInfo);
}

// создание хтмл элемента задачи
function createTaskElement(task) {
    const taskElement = document.createElement('div');
    taskElement.className = `task-item ${task.completed ? 'completed' : ''}`;
    
    // чекбокс о выполнении
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTaskCompletion(task.id));
    
    // текст задачи с редактированием
    const textSpan = document.createElement('span');
    textSpan.className = `task-text ${task.completed ? 'completed' : ''}`;
    textSpan.innerHTML = task.text;
    
    let originalText = task.text;
    let isEditing = false;
    
    // двойной клик для редактирования
    textSpan.addEventListener('dblclick', () => {
        if (isEditing) return;
        
        isEditing = true;
        textSpan.contentEditable = true;
        textSpan.classList.add('editable');
        textSpan.focus();
        
        const range = document.createRange();
        range.selectNodeContents(textSpan);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
    });
    
    textSpan.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            textSpan.blur();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            textSpan.innerHTML = originalText;
            textSpan.blur();
        }
    });
    
    // завершение редактирования
    textSpan.addEventListener('blur', () => {
        if (!isEditing) return;
        
        isEditing = false;
        textSpan.contentEditable = false;
        textSpan.classList.remove('editable');
        
        const newText = textSpan.innerHTML.trim();
        
        if (newText === '') {
            textSpan.innerHTML = originalText;
        } else if (newText !== originalText) {
            editTask(task.id, newText);
        }
    });
    
    // кнопка удаления
    const deleteButton = document.createElement('button');
    deleteButton.className = 'delete-btn';
    deleteButton.innerHTML = '×';
    deleteButton.addEventListener('click', () => deleteTask(task.id));
    
    taskElement.appendChild(checkbox);
    taskElement.appendChild(textSpan);
    taskElement.appendChild(deleteButton);
    
    return taskElement;
}

async function initializeApp() {
    console.log('Запуск приложения...');
    
    await updateUI();
    
    addTaskBtn.addEventListener('click', addTask);
    taskInput.addEventListener('keydown', async (event) => {
        if (event.key === 'Enter') {
            await addTask();
        } else if (event.key === 'Escape') {
            taskInput.value = '';
        }
    });
    
    selectAllCheckbox.addEventListener('change', toggleSelectAll);
    deleteSelectedBtn.addEventListener('click', deleteSelectedTasks);
    
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            setActiveTab(tab.dataset.filter);
        });
    });
    
    if (statAll) statAll.addEventListener('click', () => setActiveTab('all'));
    if (statActive) statActive.addEventListener('click', () => setActiveTab('active'));
    if (statCompleted) statCompleted.addEventListener('click', () => setActiveTab('completed'));
    
    console.log('Приложение готово!');
}

document.addEventListener('DOMContentLoaded', initializeApp);