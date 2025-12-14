# Bakaláři Electron Client

A modern, unofficial desktop client for the Bakaláři school system, built with Electron, React, and TypeScript. Designed with a premium, minimalist Apple-inspired aesthetic.

## Features

*   **Authentication:**
    *   Secure login using official Bakaláři API v3.
    *   **Saved Accounts:** Credentials stored securely (encrypted) for quick access.
    *   Automatic session handling.
*   **Timetable (Rozvrh):**
    *   View current/weekly timetable.
    *   Visual indicators for changes (Cancellations, Substitutions).
    *   Detailed lesson info on click.
*   **Marks (Známky):**
    *   Overview of subjects and averages.
    *   List of individual marks.
*   **Events (Akce):**
    *   School and public events calendar.
*   **Homeworks (Úkoly):**
    *   List of assignments with due dates.
*   **Absence:**
    *   Percentage overview per subject.
    *   Daily absence history.
*   **Messages (Komens):**
    *   Read Received, Sent, and Noticeboard messages.
*   **Payments (Platby):**
    *   Class fund balance and transaction history.
*   **GDPR:**
    *   Contact info for data protection commissioners.
*   **Customization:**
    *   **Dark/Light Mode:** Toggle in Profile settings.
    *   **Minimalist UI:** Clean lines, glassmorphism effects.

## Development

### Prerequisites

*   Node.js (v16+)
*   NPM

### Setup

```bash
npm install
```

### Run in Development Mode

```bash
npm run dev
```

## Building the Application

You can generate a production-ready executable using the included generator script.

### Using the Generator Script (Recommended)

This script allows you to customize the App Name and Target Platform interactively.

```bash
node genapp.js
```

Follow the prompts:
1.  **Application Name:** Enter a custom name (e.g., "My School App") or press Enter for default.
2.  **Platform:** `win`, `mac`, `linux`, or `all`.
3.  **Architecture:** `x64` (standard), `arm64`, etc.

### Manual Build

```bash
# Build for Windows
npm run build:win

# Build for macOS
npm run build:mac

# Build for Linux
npm run build:linux
```

The output files will be located in the `dist` folder.

## Architecture

*   **Main Process:** Handles API communication (`net.request`), Auth storage (`safeStorage`), and Window management.
*   **Renderer:** React application using Context API for state management.
*   **IPC:** Secure communication between Main and Renderer via `preload` script.

## Disclaimer

This is an unofficial client. "Bakaláři" is a trademark of Bakaláři software s.r.o.
