# ⚡ SnippetVault

A premium code snippet manager designed for developers. Store, tag, and search your code library with ease.

## 🚀 Setup Instructions

### 1. MongoDB
Ensure you have MongoDB running locally on `mongodb://localhost:27017`.

### 2. Backend
```bash
cd backend
npm install
npm start
```
The backend will run on `http://localhost:5001`.

### 3. Frontend
Visit `http://localhost:5001` once the server is running.

---

## 💎 MongoDB Perfection (Key Features)

In this project, MongoDB is used correctly and efficiently:

1.  **Text Indexing**: We implemented a `text` index on `title` and `code`. This allows for high-performance searching across your entire library using `$text` search.
2.  **Mongoose Validation**: Every snippet is validated against a strict schema. We use `enum` for languages to ensure data consistency.
3.  **Advanced Aggregation**: The "Trending Tags" feature uses the **MongoDB Aggregation Pipeline** (`$unwind`, `$group`, `$sort`) to calculate tag counts directly in the database.
4.  **Compound Indexing**: We indexed the `tags` field to ensure that filtering by common tags is instantaneous, even as your library grows.
5.  **Atomic Operations**: Adding and removing tags uses atomic operators to maintain data integrity.

---

## 📁 Project Structure
- `backend/`: Express API server, routes, and `mongodb/` (Models & Connection).
- `frontend/`: Modern Vanilla JS frontend with a premium glassmorphic design.
