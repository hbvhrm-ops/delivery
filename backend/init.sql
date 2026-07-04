CREATE TABLE IF NOT EXISTS Users (
    user_id SERIAL PRIMARY KEY,
    role VARCHAR(50) NOT NULL,
    phone_number VARCHAR(20),
    username VARCHAR(50),
    password_hash VARCHAR(255)
);

-- Passwords are 'admin123' and 'rider123' hashed with bcrypt
-- Admin user
INSERT INTO Users (role, username, password_hash)
SELECT 'super_admin', 'admin', '$2b$10$EP03S.vQ9h2lFpD/3.zO9uQp3N7jYw2bO/eO9U7fE2zK2B7d9n8zC'
WHERE NOT EXISTS (SELECT 1 FROM Users WHERE username = 'admin');

-- Rider user
INSERT INTO Users (role, username, password_hash)
SELECT 'rider', 'rider', '$2b$10$EP03S.vQ9h2lFpD/3.zO9uQp3N7jYw2bO/eO9U7fE2zK2B7d9n8zC'
WHERE NOT EXISTS (SELECT 1 FROM Users WHERE username = 'rider');

CREATE TABLE IF NOT EXISTS Categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS Restaurants (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    location VARCHAR(255),
    delivery_charges NUMERIC(10,2) DEFAULT 0.00
);

CREATE TABLE IF NOT EXISTS MenuItems (
    id SERIAL PRIMARY KEY,
    restaurant_id INTEGER REFERENCES Restaurants(id) ON DELETE CASCADE,
    category_id INTEGER REFERENCES Categories(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    price NUMERIC(10,2) NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS Orders (
    id SERIAL PRIMARY KEY,
    customer_id INTEGER REFERENCES Users(user_id),
    restaurant_id INTEGER REFERENCES Restaurants(id),
    rider_id INTEGER REFERENCES Users(user_id) ON DELETE SET NULL,
    status VARCHAR(50) DEFAULT 'pending',
    total_amount NUMERIC(10,2) NOT NULL,
    delivery_charges NUMERIC(10,2) NOT NULL,
    app_commission NUMERIC(10,2) DEFAULT 20.00,
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS OrderItems (
    id SERIAL PRIMARY KEY,
    order_id INTEGER REFERENCES Orders(id) ON DELETE CASCADE,
    menu_item_id INTEGER REFERENCES MenuItems(id),
    quantity INTEGER NOT NULL,
    price NUMERIC(10,2) NOT NULL
);
