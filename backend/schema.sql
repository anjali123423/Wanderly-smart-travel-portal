CREATE DATABASE IF NOT EXISTS wanderly_db;
USE wanderly_db;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS destinations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  location VARCHAR(150) NOT NULL,
  description TEXT,
  image_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS packages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  destination_id INT NULL,
  duration VARCHAR(80),
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  description TEXT,
  FOREIGN KEY (destination_id) REFERENCES destinations(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS inquiries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'new',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  package_id INT NOT NULL,
  travel_date DATE NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (package_id) REFERENCES packages(id) ON DELETE CASCADE
);

INSERT INTO destinations (name, location, description, image_url)
SELECT 'Goa Beach Escape', 'Goa, India', 'Relax on beautiful beaches and explore local markets.', 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=900'
WHERE NOT EXISTS (SELECT 1 FROM destinations WHERE name='Goa Beach Escape');
INSERT INTO destinations (name, location, description, image_url)
SELECT 'Manali Mountain Trip', 'Himachal Pradesh, India', 'Enjoy mountain views, cafes and scenic valleys.', 'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=900'
WHERE NOT EXISTS (SELECT 1 FROM destinations WHERE name='Manali Mountain Trip');
INSERT INTO packages (title, destination_id, duration, price, description)
SELECT 'Goa 3 Days', id, '3 Days / 2 Nights', 5999, 'A short beach holiday in Goa.'
FROM destinations WHERE name='Goa Beach Escape'
AND NOT EXISTS (SELECT 1 FROM packages WHERE title='Goa 3 Days');
INSERT INTO packages (title, destination_id, duration, price, description)
SELECT 'Manali 5 Days', id, '5 Days / 4 Nights', 10999, 'A refreshing mountain getaway.'
FROM destinations WHERE name='Manali Mountain Trip'
AND NOT EXISTS (SELECT 1 FROM packages WHERE title='Manali 5 Days');
