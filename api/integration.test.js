const request = require('supertest');
const app = require('./server');
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Pool pour reseed la DB avant chaque test
env = process.env;
const pool = new Pool({
  host: env.PGHOST,
  user: env.PGUSER,
  password: env.PGPASSWORD,
  database: env.PGDATABASE,
  port: env.PGPORT,
});

beforeEach(async () => {
  // Reseed la base avec le seed.sql
  const seedPath = path.join(__dirname, 'db/seed.sql');
  const seedSql = fs.readFileSync(seedPath, 'utf8');
  await pool.query(seedSql);
});

afterAll(async () => {
  await pool.end();
});

describe('/last-metro', () => {
  it('200 avec station connue (insensible à la casse)', async () => {
    const res = await request(app).get('/last-metro?station=Chatelet');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('station', 'Chatelet');
    expect(res.body).toHaveProperty('lastMetro');
    expect(res.body).toHaveProperty('line');
    expect(res.body).toHaveProperty('tz');
    // Test insensibilité à la casse
    const res2 = await request(app).get('/last-metro?station=chatelet');
    expect(res2.status).toBe(200);
    expect(res2.body.station.toLowerCase()).toBe('chatelet');
  });

  it('404 avec station inconnue', async () => {
    const res = await request(app).get('/last-metro?station=Inconnue');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
  });

  it('400 sans station', async () => {
    const res = await request(app).get('/last-metro');
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });
});

describe('/next-metro', () => {
  it('200 avec station et nextArrival au format HH:MM', async () => {
    const res = await request(app).get('/next-metro?station=Chatelet');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('station', 'Chatelet');
    expect(res.body).toHaveProperty('nextArrival');
    expect(res.body.nextArrival).toMatch(/^\d{2}:\d{2}$/);
  });
});
