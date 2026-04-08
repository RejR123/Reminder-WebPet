// ============ CUSTOM PET (Shows only for reminders) ============
const petContainer = document.getElementById('customPetContainer');
const customPet = document.getElementById('customPet');
const dialogue = document.getElementById('petDialogue');
const dialogueText = document.getElementById('dialogueText');

let hidePetTimer = null;
let petX = 0;
let petY = 0;

// Hide pet initially
petContainer.style.display = 'none';

// Show custom pet with dialogue
function showReminderPet(message, duration = 5000) {
    console.log('🎯 Showing reminder pet:', message);
    
    // Clear any existing timer
    if (hidePetTimer) clearTimeout(hidePetTimer);
    
    // Position pet near Neko.js cat
    const nekoCanvas = document.querySelector('#neko-container canvas');
    if (nekoCanvas) {
        const rect = nekoCanvas.getBoundingClientRect();
        petX = rect.left + rect.width + 20;
        petY = rect.top - 20;
    } else {
        // Fallback position
        petX = window.innerWidth / 2;
        petY = window.innerHeight / 2;
    }
    
    // Keep on screen
    petX = Math.min(petX, window.innerWidth - 100);
    petY = Math.max(60, Math.min(petY, window.innerHeight - 100));
    
   // Position pet
customPet.style.left = petX + 'px';
customPet.style.top = petY + 'px';

dialogueText.textContent = message;

// Position dialogue on RIGHT of pet
const dialogueWidth = dialogue.offsetWidth || 200;
dialogue.style.left = (petX + 100) + 'px'; // move to right
dialogue.style.top = (petY + 20) + 'px';
    // Show container
    petContainer.style.display = 'block';
    setTimeout(() => petContainer.classList.add('show'), 10);
    
    // Play pop animation
    customPet.style.animation = 'none';
    setTimeout(() => customPet.style.animation = 'popIn 0.3s ease', 10);
    
    // Hide after duration
    hidePetTimer = setTimeout(() => {
        petContainer.classList.remove('show');
        setTimeout(() => {
            petContainer.style.display = 'none';
        }, 300);
    }, duration);
}

// Click on custom pet to dismiss
customPet.addEventListener('click', () => {
    petContainer.classList.remove('show');
    setTimeout(() => {
        petContainer.style.display = 'none';
    }, 300);
    if (hidePetTimer) clearTimeout(hidePetTimer);
});

// ============ AUDIO ============
function meow() {
    console.log('🔊 Meow!');
    const audio = document.getElementById('meowSound');
    if (audio) {
        audio.currentTime = 0;
        audio.volume = 0.5;
        audio.play().catch(e => console.log('Audio error:', e));
    }
}

// Unlock audio
document.body.addEventListener('click', () => {
    const audio = document.getElementById('meowSound');
    if (audio) {
        audio.play().then(() => {
            audio.pause();
            audio.currentTime = 0;
        }).catch(() => {});
    }
}, { once: true });

// ============ REMINDER APP ============
let tasks = JSON.parse(localStorage.getItem('neko_tasks')) || [];
let timers = new Map();

function save() {
    localStorage.setItem('neko_tasks', JSON.stringify(tasks));
}

function schedule(task) {
    if (task.completed) return;
    if (timers.has(task.id)) clearTimeout(timers.get(task.id));
    
    const [h, m] = task.time.split(':');
    const now = new Date();
    const reminder = new Date();
    reminder.setHours(parseInt(h), parseInt(m), 0, 0);
    if (reminder <= now) reminder.setDate(reminder.getDate() + 1);
    
    const delay = reminder - now;
    console.log(`⏰ "${task.text}" in ${Math.round(delay/60000)} min`);
    
    const timer = setTimeout(() => {
        if (!task.completed) {
            meow();
            
            // Show custom pet with reminder message
            showReminderPet(`⏰ ${task.text}`, 6000);
            
            if (Notification.permission === 'granted') {
                new Notification('🐱 Reminder', { body: task.text, silent: true });
            }
            
            schedule(task);
        }
    }, delay);
    
    timers.set(task.id, timer);
}

function addTask() {
    const text = document.getElementById('taskInput').value.trim();
    const time = document.getElementById('timeInput').value;
    
    if (!text || !time) {
        alert('Enter task and time!');
        return;
    }
    
    const task = { id: Date.now(), text, time, completed: false };
    tasks.push(task);
    save();
    schedule(task);
    render();
    
    document.getElementById('taskInput').value = '';
}

function deleteTask(id) {
    if (timers.has(id)) {
        clearTimeout(timers.get(id));
        timers.delete(id);
    }
    tasks = tasks.filter(t => t.id !== id);
    save();
    render();
}

function toggleComplete(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    
    task.completed = !task.completed;
    
    if (task.completed) {
        if (timers.has(id)) {
            clearTimeout(timers.get(id));
            timers.delete(id);
        }
    } else {
        schedule(task);
    }
    
    save();
    render();
}

function testReminder() {
    meow();
    showReminderPet(' Test Reminder! It works! ', 5000);
}

function formatTime(t) {
    if (!t) return '';
    const [h, m] = t.split(':');
    const hour = parseInt(h) % 12 || 12;
    const ampm = parseInt(h) >= 12 ? 'PM' : 'AM';
    return `${hour}:${m} ${ampm}`;
}

function render() {
    const list = document.getElementById('taskList');
    
    if (tasks.length === 0) {
        list.innerHTML = '<div style="text-align:center;color:#999;padding:20px;">✨ No tasks yet</div>';
        return;
    }
    
    list.innerHTML = tasks.sort((a, b) => a.time.localeCompare(b.time)).map(task => `
        <li class="task-item ${task.completed ? 'completed' : ''}">
            <input type="checkbox" ${task.completed ? 'checked' : ''} onchange="toggleComplete(${task.id})">
            <span class="task-text">${task.text}</span>
            <span class="task-time">${formatTime(task.time)}</span>
            <button class="delete-btn" onclick="deleteTask(${task.id})">✕</button>
        </li>
    `).join('');
}

// ============ INITIALIZE ============
document.getElementById('addBtn').addEventListener('click', addTask);
document.getElementById('testBtn').addEventListener('click', testReminder);
document.getElementById('taskInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});

tasks.forEach(task => {
    if (!task.completed) schedule(task);
});
render();

if (Notification.permission === 'default') {
    Notification.requestPermission();
}

console.log('✅ Ready! Neko.js runs around, custom PNG appears for reminders!');