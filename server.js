import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from './db.js';
import { auth } from './auth.js';

dotenv.config();

const app = express();

app.use(cors({ origin: true }));
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      ok: true,
      message: 'Wanderly API and database connected.'
    });
  } catch (e) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// REGISTER
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password || password.length < 6) {
      return res.status(400).json({
        message: 'Enter name, email and password (at least 6 characters).'
      });
    }

    const [exists] = await pool.execute(
      'SELECT id FROM users WHERE email=?',
      [email]
    );

    if (exists.length) {
      return res.status(409).json({ message: 'Email already registered.' });
    }

    const hash = await bcrypt.hash(password, 12);

    const [result] = await pool.execute(
      "INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'user')",
      [name, email, hash]
    );

    res.status(201).json({
      message: 'Registration successful.',
      id: result.insertId
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// LOGIN
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const [rows] = await pool.execute(
      'SELECT * FROM users WHERE email=?',
      [email]
    );

    if (!rows.length || !(await bcrypt.compare(password || '', rows[0].password_hash))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const user = rows[0];

    const token = jwt.sign(
      {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.get('/api/me', auth(), (req, res) => {
  res.json({ user: req.user });
});

// DESTINATIONS
app.get('/api/destinations', async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM destinations ORDER BY id DESC'
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/destinations', auth('admin'), async (req, res) => {
  try {
    const { name, location, description, image_url } = req.body;

    if (!name || !location) {
      return res.status(400).json({
        message: 'Name and location are required.'
      });
    }

    const [r] = await pool.execute(
      'INSERT INTO destinations(name,location,description,image_url) VALUES(?,?,?,?)',
      [name, location, description || '', image_url || '']
    );

    res.status(201).json({
      id: r.insertId,
      message: 'Destination added.'
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.delete('/api/destinations/:id', auth('admin'), async (req, res) => {
  try {
    await pool.execute(
      'DELETE FROM destinations WHERE id=?',
      [req.params.id]
    );
    res.json({ message: 'Destination deleted.' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// PACKAGES
app.get('/api/packages', async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, d.name AS destination_name
      FROM packages p
      LEFT JOIN destinations d ON d.id=p.destination_id
      ORDER BY p.id DESC
    `);
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

app.post('/api/packages', auth('admin'), async (req, res) => {
  try {
    const { title, destination_id, duration, price, description } = req.body;

    if (!title || price === undefined) {
      return res.status(400).json({
        message: 'Title and price are required.'
      });
    }

    const [r] = await pool.execute(
      'INSERT INTO packages(title,destination_id,duration,price,description) VALUES(?,?,?,?,?)',
      [
        title,
        destination_id || null,
        duration || '',
        Number(price),
        description || ''
      ]
    );

    res.status(201).json({
      id: r.insertId,
      message: 'Package added.'
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// INQUIRIES
app.post('/api/inquiries', async (req, res) => {
  try {
    const { name, email, message } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({
        message: 'All fields are required.'
      });
    }

    await pool.execute(
      'INSERT INTO inquiries(name,email,message) VALUES(?,?,?)',
      [name, email, message]
    );

    res.status(201).json({
      message: 'Your inquiry has been submitted.'
    });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ADMIN INQUIRIES
app.get('/api/admin/inquiries', auth('admin'), async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM inquiries ORDER BY created_at DESC'
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ADMIN USERS
app.get('/api/admin/users', auth('admin'), async (_req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id,name,email,role,created_at FROM users ORDER BY id DESC'
    );
    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// BOOKINGS
app.post('/api/bookings', auth('user'), async (req, res) => {
  try {
    const { package_id, travel_date } = req.body;

    if (!package_id || !travel_date) {
      return res.status(400).json({
        message: 'Please select package and travel date.'
      });
    }

    const [packages] = await pool.execute(
      'SELECT destination_id, price FROM packages WHERE id=?',
      [package_id]
    );

    if (!packages.length) {
      return res.status(404).json({
        message: 'Package not found.'
      });
    }

    const destination_id = packages[0].destination_id;
    const total_price = packages[0].price;

    if (!destination_id) {
      return res.status(400).json({
        message: 'This package has no destination assigned. Please select another package.'
      });
    }

    const [r] = await pool.execute(
      `INSERT INTO bookings
      (user_id, package_id, destination_id, travel_date, travelers, total_price)
      VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, package_id, destination_id, travel_date, 1, total_price]
    );

    res.status(201).json({
      id: r.insertId,
      message: 'Booking request submitted successfully.'
    });

  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// USER BOOKINGS
app.get('/api/bookings/mine', auth('user'), async (req, res) => {
  try {
    const [rows] = await pool.execute(`
      SELECT b.*, p.name AS package_title
      FROM bookings b
      JOIN packages p ON p.id=b.package_id
      WHERE b.user_id=?
      ORDER BY b.id DESC
    `, [req.user.id]);

    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// ADMIN BOOKINGS
app.get('/api/admin/bookings', auth('admin'), async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT b.*, u.name AS user_name, u.email,
      p.title AS package_title
      FROM bookings b
      JOIN users u ON u.id=b.user_id
      JOIN packages p ON p.id=b.package_id
      ORDER BY b.id DESC
    `);

    res.json(rows);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// UPDATE BOOKING STATUS
app.patch('/api/admin/bookings/:id', auth('admin'), async (req, res) => {
  try {
    const { status } = req.body;

    if (!['pending', 'confirmed', 'cancelled'].includes(status)) {
      return res.status(400).json({
        message: 'Invalid status.'
      });
    }

    await pool.execute(
      'UPDATE bookings SET status=? WHERE id=?',
      [status, req.params.id]
    );

    res.json({ message: 'Booking status updated.' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// START SERVER
const port = Number(process.env.PORT || 5000);

app.listen(port, () => {
  console.log(`Wanderly API running at http://localhost:${port}`);
});