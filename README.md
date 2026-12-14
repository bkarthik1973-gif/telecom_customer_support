# telecom_customer_support

Minimal React telecom support chat using the Gemini JavaScript SDK.

Set `GEMINI_API_KEY=your-gemini-api-key` in the project-root `.env` file,
then start the frontend. Vite maps this variable to
`import.meta.env.VITE_GEMINI_API_KEY` for the chat component. An explicit
`VITE_GEMINI_API_KEY` takes precedence if both are set.

```powershell
npm install
npm run dev
```

The chat calls Gemini directly from the browser and continues the conversation
using the previous interaction ID. Create a production frontend build with
`npm run build`.

## Deployment

Netlify builds the React frontend using `netlify.toml` and publishes `dist`.
Set `VITE_GEMINI_API_KEY` in the Netlify environment variables.

**Security:** A `VITE_` variable is included in the browser bundle and can be
viewed by site visitors. Use a dedicated API key with appropriate restrictions
and quotas; do not use an unrestricted secret key. A server-side API is safer
for production use.

The FastAPI app in `gen.py` remains independently deployable on Vercel using
`pyproject.toml`, but the React frontend no longer calls it.