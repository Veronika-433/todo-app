const express = require('express');
const db = require('./db');
const tasksRouter = require('./routes/tasks');
const escapeHtml = require('escape-html');

const app = express();

// защита от дос
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// защита от xss
app.use((req, res, next) => {
    const originalJson = res.json;
    res.json = function(data) {
        const escapeData = (obj) => {
            if (typeof obj === 'string') return escapeHtml(obj);
            if (Array.isArray(obj)) return obj.map(escapeData);
            if (obj && typeof obj === 'object') {
                const result = {};
                for (const key in obj) {
                    result[key] = escapeData(obj[key]);
                }
                return result;
            }
            return obj;
        };
        return originalJson.call(this, escapeData(data));
    };
    next();
});

// ограничение количества запросов
const requestLimit = {};

app.use((req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;
    const now = Date.now();
    
    if (!requestLimit[ip]) {
        requestLimit[ip] = [];
    }

    
    requestLimit[ip] = requestLimit[ip].filter(time => now - time < 60000);
    
    // Не больше 30 запросов в минуту
    if (requestLimit[ip].length >= 30) {
        return res.status(429).json({ error: 'Слишком много запросов' });
    }
    
    requestLimit[ip].push(now);
    next();
});


// запись всех запросов
app.use((req, res, next) => {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] ${req.method} ${req.url}`);
    next();
});


app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});


app.use('/tasks', tasksRouter);


app.get('/', (req, res) => {
    res.json({ message: 'TODO API работает! Используйте /tasks' });
});

// Обработка ошибок 
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Ошибка сервера' });
});

const PORT = 3000;

app.listen(PORT, () => {
    console.log(`=================================`);
    console.log(`Сервер запущен на http://localhost:${PORT}`);
    console.log(`=================================`);
});