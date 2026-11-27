# ResearchOS Web UI

AI-powered PhD Academic Research & Policy Intelligence Workspace built with Next.js + Tailwind CSS for instant GitHub + Vercel deployment.

## Features
- **AI Research Specialists (`/api/chat`):** ASTRA Coordinator, Literature & Theory, Policy & Myanmar, Writing & Reviewer 2 (Burmese + English).
- **Verified Academic Paper Search (`/api/papers`):** Live OpenAlex API (2021–2026) with real DOIs, Open-Access PDFs, abstracts, APA 7 copy, and Obsidian `.md` export.
- **Myanmar & SEA News Intelligence (`/api/news`):** Live deduplicated public RSS feeds with 1-click bilingual AI analysis.
- **Vault Briefings & 11 PhD Templates (`/api/library`):** Browse, copy, and download shared Obsidian notes and templates.
- **Optional Passcode Gate:** Set `RESEARCHOS_PASSCODE` in Vercel Environment Variables to restrict access.

## Deploy to Vercel
1. Push this repo to GitHub.
2. Import the GitHub repo in [Vercel](https://vercel.com/new).
3. Add Environment Variable:
   - `GEMINI_API_KEY` (your Google AI Studio API key)
   - `RESEARCHOS_PASSCODE` (optional shared password for invited users)
4. Click **Deploy**.
