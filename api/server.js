"use strict";
require('dotenv').config();
const express = require("express");
const cors = require('cors');
const { Pool } = require('pg');
const { nextTimeFromNow } = require('./utils');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialisation du pool PostgreSQL
const dbPool = new Pool({
  host: process.env.PGHOST,
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
  port: process.env.PGPORT,
});

// Middleware CORS
app.use(cors());

// Logger minimal: méthode, chemin, status, durée
app.use((req, res, next) => {
  const t0 = Date.now();
  res.on('finish', () => {
    const dt = Date.now() - t0;
    console.log(`${req.method} ${req.path} -> ${res.statusCode} ${dt}ms`);
  });
  next();
});

// Santé
app.get('/health', (_req, res) => res.status(200).json({ status: 'ok', service: 'dernier-metro-api' }));

// Endpoint métier minimal
app.get('/next-metro', (req, res) => {
  const station = (req.query.station || '').toString().trim();
  if (!station) return res.status(400).json({ error: "missing station" });
  return res.status(200).json({ station, line: 'M1', headwayMin: 3, nextArrival: nextTimeFromNow(3) });
});


// endpoint dernier_metro
app.get("/last-metro", async (req, res) => {
    const station = req.query.station;
    if (!station || station.trim() === "") {
        return res.status(400).json({ error: "missing station" });
    }

    try {
        // Récupérer metro.defaults
        const defaultsRes = await dbPool.query(
            "SELECT value FROM config WHERE key = $1",
            ["metro.defaults"]
        );
        if (defaultsRes.rows.length === 0) {
            return res.status(500).json({ error: "metro.defaults not found" });
        }
        const defaults = defaultsRes.rows[0].value;

        // Récupérer metro.last
        const lastRes = await dbPool.query(
            "SELECT value FROM config WHERE key = $1",
            ["metro.last"]
        );
        if (lastRes.rows.length === 0) {
            return res.status(500).json({ error: "metro.last not found" });
        }
        const lastMap = lastRes.rows[0].value;

        // Chercher station insensible à la casse
        const stationLower = station.toLowerCase();
        const foundStation = Object.keys(lastMap).find(
            (key) => key.toLowerCase() === stationLower
        );

        if (!foundStation) {
            return res.status(404).json({ error: "unknown station" });
        }

        // Réponse JSON
        res.status(200).json({
            station: foundStation,
            lastMetro: lastMap[foundStation],
            line: defaults.line || "M1",
            tz: defaults.tz || "Europe/Paris",
        });
    } catch (error) {
        console.error("Error /last-metro:", error);
        res.status(500).json({ error: "internal server error" });
    }
});


// 404 JSON
app.use((_req, res) => res.status(404).json({ error: 'not found' }));

app.listen(PORT, () => console.log(`API ready on http://localhost:${PORT}`));

module.exports = app;
