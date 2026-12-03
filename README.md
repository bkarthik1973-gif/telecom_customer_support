# telecom_customer_support

Minimal React chat interface with a FastAPI backend.

Install the Python dependencies and create a `.env` file in the project root:

```powershell
python -m pip install -r requirements.txt
```

Add `GEMINI_API_KEY=your-gemini-api-key` to `.env`. Keep this key out of the frontend.

Start the backend and frontend in separate terminals:

```powershell
uvicorn gen:app --reload --port 8001
```

```powershell
npm install
npm run dev
```

The Vite development server proxies `/api` requests to FastAPI on port 8001.
Create a production frontend build with `npm run build`.