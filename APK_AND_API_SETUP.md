# APK Build & Local AI API Keys Setup

## 1. Local AI API Keys (Claude & Free Models)

You can now configure your own API keys **directly inside the app** (no backend server required — great for Android APK builds):

1. Open the app and go to **Settings** (`Profile, Preferences & Backup Vault`).
2. Find the **Local AI API Keys (Claude & Free Models)** section.
3. Choose your provider:
   - **Claude (Anthropic)** — `claude-sonnet-4-20250514`, `claude-3-5-haiku-20241022`
   - **Google Gemini (Free Tier)** — `gemini-2.5-flash`
   - **Groq Cloud (Free Tier)** — `llama-3.3-70b-versatile`
   - **OpenRouter (Free Models)** — `meta-llama/llama-3.3-70b-instruct:free`, `google/gemma-3-27b-it:free`, `deepseek/deepseek-r1:free`
   - **Custom OpenAI-Compatible** — Ollama, LM Studio, Hugging Face, Mistral, etc.
4. Paste your key, toggle **Use Local Key in AI Tutor**, and click **Save Keys Locally**.

Keys stay in your device's `localStorage` and are sent only directly to the AI provider you selected.

For local development with the Node/Express server, copy `.env.example` to `.env` and add your keys there.

---

## 2. Converting This Repo to an Android `.apk`

Because building an APK requires the Android SDK + Gradle (which cannot run in a restricted cloud sandbox without network access), this project includes a ready-to-use **GitHub Actions workflow** that builds the APK automatically in the cloud:

1. Create a new GitHub repository and upload/push all files from this zip (including `.github/workflows/build-apk.yml` and `capacitor.config.json`).
2. Open your repository on GitHub and go to the **Actions** tab.
3. Wait for the **Build Android APK** workflow to finish (or click **Run workflow**).
4. Open the completed run and download **`AI-Exam-Studio-Pro-debug-apk`** from **Artifacts**.
5. Unzip it to get **`app-debug.apk`**, transfer it to your Android phone, and install it.

### Optional: Build locally with Android Studio
```bash
npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
npx cap open android
```
Then inside Android Studio: **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
