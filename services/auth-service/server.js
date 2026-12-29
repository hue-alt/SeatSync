import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcryptjs from 'bcryptjs';

const app = express();
const port = process.env.PORT || 3004;
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const usersFilePath = path.join(__dirname, 'data', 'users.json');

function loadUsers() {
    if (!fs.existsSync(usersFilePath)) {
        return [];
    }
    const raw = fs.readFileSync(usersFilePath, 'utf8');
    return JSON.parse(raw);
}

function saveUsers(users) {
    fs.mkdirSync(path.dirname(usersFilePath), { recursive: true });
    fs.writeFileSync(usersFilePath, JSON.stringify(users, null, 2));
}

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
    res.status(200).json({ service: 'auth-service', status: 'up' });
});

app.post('/auth/register', async (req, res) => {
    const body = req.body || {};
    const name = body.name;
    const email = body.email;
    const password = body.password;

    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Name, email and password are required' });
    }

    const trimmedName = String(name).trim();
    const normalizedEmail = String(email).trim().toLowerCase();

    if (!trimmedName || !normalizedEmail.includes('@')) {
        return res.status(400).json({ error: 'Invalid name or email format' });
    }

    if (String(password).length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters long' });
    }

    const users = loadUsers();
    const existingUser = users.find((user) => user.email === normalizedEmail);
    if (existingUser) {
        return res.status(409).json({ error: 'Email already exists' });
    }

    const passwordHash = await bcryptjs.hash(String(password), 10);
    const newUser = {
        id: `user-${Date.now()}`,
        name: trimmedName,
        email: normalizedEmail,
        passwordHash: passwordHash,
    };
    users.push(newUser);
    saveUsers(users);

    const publicUser = { id: newUser.id, name: newUser.name, email: newUser.email };
    const token = jwt.sign(publicUser, JWT_SECRET, { expiresIn: '2h' });

    res.status(201).json({ token: token, user: publicUser });
});

app.post('/auth/login', async (req, res) => {
    const body = req.body || {};
    const email = body.email;
    const password = body.password;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const users = loadUsers();
    const user = users.find((u) => u.email === normalizedEmail);
    if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
    }

    const passwordMatch = await bcryptjs.compare(String(password), user.passwordHash);
    if (!passwordMatch) {
        return res.status(401).json({ error: 'Invalid email or password' });
    }

    const publicUser = { id: user.id, name: user.name, email: user.email };
    const token = jwt.sign(publicUser, JWT_SECRET, { expiresIn: '2h' });
    res.status(200).json({ token: token, user: publicUser });
});

app.get('/auth/me', (req, res) => {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Missing or invalid Authorization header' });
    }

    const token = header.slice(7).trim();
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        res.status(200).json({
            user: {
                id: decoded.id,
                name: decoded.name,
                email: decoded.email,
            },
        });
    } catch {
        res.status(401).json({ error: 'Invalid token' });
    }
});

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    app.listen(port, () => {
        console.log(`auth-service running on http://localhost:${port}`);
    });
}

export { app };
