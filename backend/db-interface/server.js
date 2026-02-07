const express = require("express");
const { Pool } = require("pg");
const format = require("pg-format");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// 🔑 ADMIN CONNECTION (always connect to postgres DB)
const pool = new Pool({
  user: "postgres",
  host: "localhost",
  database: "postgres", // IMPORTANT
  password: "anshik",   // 🔥 use ONE correct password everywhere
  port: 5432,
});


app.post("/api/create", async (req, res) => {
  const { name } = req.body;

  if (!name || !/^[a-z_][a-z0-9_]*$/.test(name)) {
    return res.status(400).json({ error: "Invalid database name format" });
  }

  try {
    // prevent duplicate DB
    const exists = await pool.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [name]
    );

    if (exists.rowCount > 0) {
      return res.status(409).json({ error: "Database already exists" });
    }

    const sql = format("CREATE DATABASE %I", name);
    await pool.query(sql);

    res.json({ message: `Database "${name}" created successfully` });
  } catch (err) {
    console.error("CREATE DB ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});


app.get("/check-database", async (req, res) => {
  const { name } = req.query;

  if (!name) {
    return res.status(400).json({ error: "Database name is required" });
  }

  try {
    const result = await pool.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [name]
    );

    res.json({ exists: result.rowCount > 0 });
  } catch (err) {
    console.error("CHECK DB ERROR:", err.message);
    res.status(500).json({ error: "Database check failed" });
  }
});

app.post("/api/migrate", async (req, res) => {
  const { source, target } = req.body;

  if (!source || !target) {
    return res.status(400).json({ error: "Source and target are required" });
  }

  try {
    // check source exists
    const sourceCheck = await pool.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [source]
    );

    if (sourceCheck.rowCount === 0) {
      return res.status(404).json({ error: "Source database does not exist" });
    }

    // check target already exists
    const targetCheck = await pool.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [target]
    );

    if (targetCheck.rowCount > 0) {
      return res.status(409).json({ error: "Target database already exists" });
    }

    // clone DB using TEMPLATE
    const sql = format(
      "CREATE DATABASE %I WITH TEMPLATE %I",
      target,
      source
    );

    await pool.query(sql);

    res.json({
      message: `Database migrated successfully from "${source}" to "${target}"`,
    });
  } catch (err) {
    console.error("MIGRATION ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
