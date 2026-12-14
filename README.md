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

The Vite development server proxies `/api` requests to FastAPI on port 8001 when
`VITE_API_BASE_URL` is unset. Create a production frontend build with `npm run build`.

## Deployment

Deploy the React frontend and FastAPI backend as separate projects:

- **Netlify (frontend):** `netlify.toml` configures `npm run build` and publishes
  `dist`. Set `VITE_API_BASE_URL` to the deployed Vercel API origin, such as
  `https://your-api.vercel.app` (no trailing slash).
- **Vercel (backend):** `pyproject.toml` points to the FastAPI app as `gen:app`.
  Set `GEMINI_API_KEY` and `FRONTEND_ORIGINS` in the Vercel project’s environment
  variables. `FRONTEND_ORIGINS` should contain your Netlify site origin, such as
  `https://your-site.netlify.app`; separate multiple origins with commas.

Redeploy each project after changing its environment variables.