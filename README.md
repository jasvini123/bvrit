MediQR — Local Development

Overview
- Backend (server) is in `server/` (Express, MongoDB)
- Frontend (client) is in `client/` (Vite + React)

Setup
1. Install dependencies for both server and client

   cd server
   npm install

   cd ../client
   npm install

2. Create server .env from `.env.example` and fill values (especially `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`).

3. Start MongoDB locally (e.g., with `mongod`), or use a hosted MongoDB and set `MONGO_URI`.

4. Run the server and client

   # start server
   cd server
   npm run dev   # or `node server.js` for production

   # start client
   cd ../client
   npm run dev

Notes
- Gemini integration uses Google Generative Language REST API. Set `GEMINI_API_KEY` and optional `GEMINI_MODEL` in `.env`.
- If you don't have a Gemini API key, AI features will return safe defaults but the service will still work.
- Uploaded PDF files are stored in `server/uploads`.

Testing flow
1. Register a user in the app.
2. Login and go to Medical → Upload Report. Upload a PDF.
3. The server will extract text from the PDF, call Gemini for analysis and summary, and save results to MongoDB.
4. Go to Medical Dashboard to view cards with risk level and AI analysis.
5. Generate QR for a specific record via the QR view; scan to open emergency page which can record scan metadata.

If you run into issues, check server logs for PDF parse errors and Gemini API errors (they are logged to console).