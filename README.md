## MERN Real-Time Chat App

This is a simple **MERN stack** chat application with:

- **User authentication** (register & login, JWT-based)
- **Real-time messaging** via Socket.IO
- **MongoDB** for persisting users and messages

The project is split into two parts:

- `server` – Node.js/Express backend (API + WebSocket server)
- `client` – React frontend (Vite)

---

### Prerequisites

- Node.js (v18+ recommended)
- npm or yarn
- MongoDB running locally or a MongoDB Atlas URI

---

### Backend (`server`)

1. Navigate to the backend folder:

   ```bash
   cd server
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file based on `.env.example`:

   ```bash
   cp .env.example .env   # on Windows PowerShell: copy .env.example .env
   ```

   Update the values as needed (MongoDB URI, JWT secret, port).

4. Start the backend in development mode:

   ```bash
   npm run dev
   ```

   The API and Socket.IO server will run on `http://localhost:5000` by default.

---

### Frontend (`client`)

1. In another terminal, navigate to the frontend folder:

   ```bash
   cd client
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the React dev server:

   ```bash
   npm run dev
   ```

   Vite will show a URL like `http://localhost:5173`. Open it in your browser.

---

### Using the App

1. Register a new user account.
2. Log in with that account.
3. After login, you are taken to the chat screen where you can:
   - See existing messages loaded from MongoDB.
   - Send new messages, which appear in real-time (open multiple browser windows to see the effect).

---

### Environment Variables (Backend)

Create `server/.env` with values like:

```bash
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/mern_chat
JWT_SECRET=change_this_to_a_strong_secret
```

Do **not** commit your `.env` file to Git; it is already ignored via `.gitignore`.

---

### Ready for GitHub

To initialize a Git repository and push:

```bash
cd c:\Users\Admin\OneDrive\Documents\VBCF1
git init
git add .
git commit -m "Initial commit: MERN chat app"
git branch -M main
git remote add origin <YOUR_REPO_URL>
git push -u origin main
```

Replace `<YOUR_REPO_URL>` with the URL of your GitHub repository.

