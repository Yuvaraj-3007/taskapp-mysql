// ============================================
// Task Manager API - Node.js + MySQL
// Author: Yuvaraj Pandian
// Purpose: DevOps Docker Practice
// Stack: Express.js + MySQL
// ============================================

const express = require("express");
const mysql = require("mysql2/promise");

const app = express();
app.use(express.json());

// Database connection - "db" is the Docker container name
let pool;

async function connectDB() {
  // Wait for MySQL to be ready (retry logic)
  for (let i = 0; i < 10; i++) {
    try {
      pool = await mysql.createPool({
        host: "db",
        port: 3306,
        user: "yuvaraj",
        password: "devops123",
        database: "taskdb",
        waitForConnections: true,
      });
      await pool.query("SELECT 1");
      console.log("Connected to MySQL!");
      return;
    } catch (err) {
      console.log(`Waiting for MySQL... attempt ${i + 1}/10`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
  console.error("Failed to connect to MySQL");
  process.exit(1);
}

// Create table on startup
async function init() {
  await connectDB();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INT AUTO_INCREMENT PRIMARY KEY,
      title VARCHAR(255) NOT NULL,
      done BOOLEAN DEFAULT false,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  console.log("Database table ready!");
}
init();

// GET / - App info
app.get("/", (req, res) => {
  res.json({
    app: "Task Manager API",
    database: "MySQL",
    server: "Contabo VPS",
    author: "Yuvaraj Pandian",
    endpoints: {
      "GET /": "This info",
      "GET /tasks": "List all tasks",
      "POST /tasks": "Create a task (send {title: 'your task'})",
      "PUT /tasks/:id/done": "Mark task as done",
      "DELETE /tasks/:id": "Delete a task",
    },
  });
});

// GET /tasks - List all tasks
app.get("/tasks", async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM tasks ORDER BY id");
  res.json({ total: rows.length, tasks: rows });
});

// POST /tasks - Create a new task
app.post("/tasks", async (req, res) => {
  const { title } = req.body;
  if (!title) return res.status(400).json({ error: "Title is required" });
  const [result] = await pool.query("INSERT INTO tasks (title) VALUES (?)", [
    title,
  ]);
  const [rows] = await pool.query("SELECT * FROM tasks WHERE id = ?", [
    result.insertId,
  ]);
  res.status(201).json(rows[0]);
});

// PUT /tasks/:id/done - Mark task as done
app.put("/tasks/:id/done", async (req, res) => {
  const { id } = req.params;
  const [result] = await pool.query(
    "UPDATE tasks SET done = true WHERE id = ?",
    [id]
  );
  if (result.affectedRows === 0)
    return res.status(404).json({ error: "Task not found" });
  const [rows] = await pool.query("SELECT * FROM tasks WHERE id = ?", [id]);
  res.json(rows[0]);
});

// DELETE /tasks/:id - Delete a task
app.delete("/tasks/:id", async (req, res) => {
  const { id } = req.params;
  const [check] = await pool.query("SELECT * FROM tasks WHERE id = ?", [id]);
  if (check.length === 0)
    return res.status(404).json({ error: "Task not found" });
  await pool.query("DELETE FROM tasks WHERE id = ?", [id]);
  res.json({ message: "Task deleted", task: check[0] });
});

// Start server
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Task Manager API running on port ${PORT}`);
  console.log(`Database: MySQL`);
  console.log(`Author: Yuvaraj Pandian`);
});
