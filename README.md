# Cortexa AI

Use **Settings → Gemini API Key** to configure Gemini Live and Gemini background models. In **Other Providers**, connect Claude, OpenAI, Qwen, Grok, DeepSeek, OpenRouter, Groq, or a custom OpenAI-compatible API. After model discovery, select a provider model for typed chat, background text tasks, or both. For a custom provider, enter the API base URL, such as `https://provider.example/v1`. Local compatible services also accept a loopback HTTP URL. An explicit model ID is available for custom and Qwen endpoints that do not list models.

This is a desktop application built with Electron, React, TypeScript, and TailwindCSS.

## Project Structure

- `src/` - React frontend code
  - `App.tsx` - Main UI component
  - `main.tsx` - Entry point
- `electron/` - Electron main process code
- `dist/` - Built files (created after build)

## How to Run

On Windows, double-click `run.bat` to build and launch Cortexa AI.

1. **Install Dependencies** (if you haven't already):
   ```bash
   npm install
   ```

2. **Start Development Mode**:
   This runs the React dev server and the Electron app window simultaneously.
   ```bash
   npm run electron:dev
   ```

3. **Build for Production**:
   To create an executable (.exe on Windows, .dmg on Mac):
   ```bash
   npm run electron:build
   ```
   The output file will be in the `dist` or `release` folder.

## Features

- **Custom UI**: Designed according to your sketch with a 3-column layout.
- **System Stats**: Placeholder chart for CPU/RAM usage.
- **Visualizer**: Animated circle visualizer in the center.
- **Transcription**: Placeholder for right sidebar content.

## Note

Since we are currently in the UI development phase, most buttons and data are placeholders.
