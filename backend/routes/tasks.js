const express = require('express');
const db = require('../db');

const router = express.Router();

// ПОЛУЧЕНИЕ ВСЕХ ЗАДАЧ
router.get('/', (req, res) => {
    const filter = req.query.filter || 'all';
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 5; // 5 задач на странице
    
    const offset = (page - 1) * limit;
    
    let whereClause = '';
    let params = [];

    if (filter === 'active') {
        whereClause = 'WHERE completed = ?';
        params = [0];
    } else if (filter === 'completed') {
        whereClause = 'WHERE completed = ?';
        params = [1];
    }

    const query = `
        SELECT * FROM tasks 
        ${whereClause}
        ORDER BY id DESC
        LIMIT ? OFFSET ?
    `;

    const allParams = [...params, limit, offset];
    
    console.log('SQL Query:', query, allParams);
    
    db.all(query, allParams, (err, rows) => {
        if (err) {
            return res.status(500).json({ error: 'Ошибка базы данных' });
        }
        res.json(rows);
    });
});

// СОЗДАНИЕ НОВОЙ ЗАДАЧИ
router.post('/', (req, res) => {
    const { text, completed } = req.body;

    const query = `
        INSERT INTO tasks (text, completed) 
        VALUES (?, ?)
    `;
    
    console.log('SQL Query:', query, [text, completed ? 1 : 0]);
    
    db.run(query, [text, completed ? 1 : 0], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Ошибка базы данных' });
        }
        
        res.status(201).json({
            id: this.lastID,
            text: text,
            completed: completed ? 1 : 0
        });
    });
});

// ОБНОВЛЕНИЕ ЗАДАЧИ 
router.put('/:id', (req, res) => {
    const id = req.params.id;
    const { text, completed } = req.body;

    const query = `
        UPDATE tasks 
        SET text = ?, completed = ?
        WHERE id = ?
    `;
    
    console.log('SQL Query:', query, [text, completed ? 1 : 0, id]);
    
    db.run(query, [text, completed ? 1 : 0, id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Ошибка базы данных' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Задача не найдена' });
        }
        
        res.json({
            id: parseInt(id),
            text: text,
            completed: completed ? 1 : 0
        });
    });
});

// УДАЛЕНИЕ ЗАДАЧИ ПО ID
router.delete('/:id', (req, res) => {
    const id = req.params.id;

    const query = `DELETE FROM tasks WHERE id = ?`;
    
    console.log('SQL Query:', query, [id]);
    
    db.run(query, [id], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Ошибка базы данных' });
        }
        
        if (this.changes === 0) {
            return res.status(404).json({ error: 'Задача не найдена' });
        }
        
        res.json({ message: 'Задача удалена', id: parseInt(id) });
    });
});

// УДАЛЕНИЕ ВСЕХ ВЫПОЛНЕННЫХ ЗАДАЧ
router.delete('/completed/all', (req, res) => {

    const query = `DELETE FROM tasks WHERE completed = ?`;
    
    console.log('SQL Query:', query, [1]);
    
    db.run(query, [1], function(err) {
        if (err) {
            return res.status(500).json({ error: 'Ошибка базы данных' });
        }
        
        res.json({ 
            message: 'Все выполненные задачи удалены',
            count: this.changes 
        });
    });
});

module.exports = router;