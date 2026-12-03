# Installation Guide

## System Requirements

- **Node.js:** Version 20 or higher
- **npm:** Version 9 or higher (bundled with Node.js)
- **Operating System:** Windows, macOS, or Linux

## Installing Node.js

If Node.js is not installed on your system:

### Windows

1. Download the installer from [nodejs.org](https://nodejs.org/)
2. Run the installer (`.msi` file)
3. Follow the installation wizard
4. Verify installation:
   ```powershell
   node --version
   npm --version
   ```

### macOS

Using Homebrew:
```bash
brew install node
```

Or download from [nodejs.org](https://nodejs.org/)

### Linux (Ubuntu/Debian)

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

## Project Setup

Once Node.js is installed:

### 1. Install Dependencies

```bash
cd the-time-set
npm install
```

This will install:
- Next.js 15
- React 19
- TypeScript 5.7
- Tailwind CSS 3.4
- All development dependencies

Expected output: Dependencies install without errors (warnings are acceptable).

### 2. Verify Installation

```bash
npm run build
```

Expected output:
- TypeScript compilation succeeds
- Next.js build completes
- Route manifest generated
- No errors

### 3. Start Development Server

```bash
npm run dev
```

Expected output:
```
▲ Next.js 15.x.x
- Local:        http://localhost:3000
```

Open `http://localhost:3000` in your browser.

## Troubleshooting

### "npm: command not found"

Node.js is not installed or not in your PATH.
- Reinstall Node.js
- On Windows, restart your terminal/PowerShell after installation

### "Cannot find module" errors

Dependencies are missing or corrupted.
```bash
rm -rf node_modules package-lock.json
npm install
```

### Port 3000 already in use

Another process is using port 3000.
```bash
# Windows PowerShell
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process

# macOS/Linux
lsof -ti:3000 | xargs kill
```

Or use a different port:
```bash
npm run dev -- -p 3001
```

### TypeScript errors during build

Check TypeScript version:
```bash
npx tsc --version
```

Should be 5.7 or higher. If not:
```bash
npm install typescript@latest --save-dev
```

## Next Steps

After successful installation, see:
- **README.md** for architecture overview
- **BUILD_VERIFICATION.md** for comprehensive testing checklist
- `/debug/1969-07-20` for a live demo

## Support

This is a Kiroween 2026 hackathon project. For issues:
1. Check BUILD_VERIFICATION.md
2. Review console output for specific error messages
3. Ensure all prerequisites are met
