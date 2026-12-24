# Bharath AI 🇮🇳

A responsive multi-model AI chat web app with ChatGPT (OpenAI) and Gemini (Google) in one interface.

## Included features

- Switch between ChatGPT and Gemini
- Chat conversations saved in browser local storage
- New chat and delete chat
- Image upload and image-aware prompts (up to 4 MB)
- Tamil voice input where browser speech recognition is supported
- Dark and light themes
- Responsive desktop and mobile layout
- Server-side API calls so provider keys are not exposed in browser code

## Requirements

- Node.js 18 or newer
- An OpenAI API key for ChatGPT
- A Gemini API key for Gemini
- Vercel account for the simplest deployment

API access may require billing or an available free quota. ChatGPT Plus/ChatGPT subscriptions do not include OpenAI API credits; API billing is separate. Gemini API availability and quotas depend on Google's current terms.

## Run locally

Install dependencies:

```bash
npm install
```

For the complete app including the `/api/chat` serverless endpoint, use Vercel CLI:

```bash
npm install -g vercel
vercel dev
```

Create a `.env.local` file in the project root:

```env
OPENAI_API_KEY=your_openai_api_key
GEMINI_API_KEY=your_gemini_api_key
```

Open the local URL shown by Vercel (usually http://localhost:3000).

> `npm run dev` starts only the Vite frontend. The AI endpoint is a Vercel serverless function, so use `vercel dev` to test AI chat locally.

## Deploy to Vercel

1. Create a GitHub repository named `Bharath-AI`.
2. Upload the contents of this ZIP to the repository (upload the files/folders inside the ZIP, not the ZIP file itself).
3. In Vercel, choose **Add New → Project** and import the GitHub repository.
4. Keep the framework as Vite. Vercel should detect `npm run build` and the `dist` output folder.
5. Open **Project → Settings → Environment Variables**.
6. Add:
   - `OPENAI_API_KEY` — your OpenAI API key
   - `GEMINI_API_KEY` — your Gemini API key
7. Redeploy the project after adding the variables.

## Get API keys

- OpenAI: https://platform.openai.com/api-keys
- Gemini: https://aistudio.google.com/app/apikey

Never paste API keys into chat, frontend files, GitHub commits, screenshots, or public repositories. Add them only as local environment variables or Vercel Environment Variables.

## Models used

- OpenAI: `gpt-4.1-mini`
- Gemini: `gemini-2.5-flash`

Model availability can change by account, region, or provider. If a model is unavailable to your API account, update its model name in `api/chat.js`.

## Important notes

- This starter project does not include user login or cloud-synced chat history. Chats stay in the current browser/device.
- Voice input uses the browser's speech recognition feature and may not work in every browser.
- Image understanding is sent to the selected provider. Image uploads are limited to 4 MB by this app.
- Do not publish or share your API keys. If a key is exposed, revoke it and create a new one.
