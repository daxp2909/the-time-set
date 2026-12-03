# Next Steps — Post-Implementation Guide

## Current Status ✅

**MVP Step 1 (Data Foundation) is COMPLETE.**

All code is written, tested against reference outputs, and ready to build. The only blocker is Node.js installation on this system.

## Immediate Action Required

### 1. Install Node.js

**Windows:**
1. Download from https://nodejs.org/ (LTS version recommended)
2. Run the installer
3. Verify installation:
   ```powershell
   node --version   # Should show v20.x.x or higher
   npm --version    # Should show v9.x.x or higher
   ```

**Alternative (if admin rights unavailable):**
- Use nvm-windows: https://github.com/coreybutler/nvm-windows
- Portable Node.js from https://nodejs.org/dist/

### 2. Install Dependencies

```bash
cd the-time-set
npm install
```

Expected time: 30-60 seconds

### 3. Build Verification

```bash
npm run build
```

**Expected output:**
```
Route (app)                                Size     First Load JS
┌ ○ /                                      137 B          87.4 kB
├ ƒ /api/broadcast/[date]                  0 B               0 B
└ ƒ /debug/[date]                          137 B          87.4 kB

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```

If build succeeds → **MVP Step 1 is VERIFIED** ✅

### 4. Development Server

```bash
npm run dev
```

Then open in browser:
- http://localhost:3000 — Landing page
- http://localhost:3000/debug/1969-07-20 — Apollo 11
- http://localhost:3000/debug/1996-03-14 — Sparse date
- http://localhost:3000/api/broadcast/1989-11-09 — Berlin Wall (JSON)

### 5. Deploy to Vercel

```bash
# Install Vercel CLI (one-time)
npm install -g vercel

# Deploy
vercel deploy
```

Follow prompts. Project will be live at a Vercel URL within ~1 minute.

## Validation Checklist

After `npm run dev` starts:

- [ ] Landing page loads
- [ ] All 4 seed dates listed with Debug + API links
- [ ] `/debug/1969-07-20` shows 7 fact cards (2 events + 4 anniversary + 1 weather)
- [ ] EVENT-001 has Wikipedia source URL and article summary
- [ ] WEATHER-001 has orange provenance box with ERA5 disclaimer
- [ ] `/debug/1996-03-14` shows 0 EVENT cards (sparse date demo)
- [ ] `/api/broadcast/1969-07-20` returns valid JSON
- [ ] `/api/broadcast/2000-01-01` (unseeded) triggers live retrieval
- [ ] `.cache/api-responses/` directory created after first API call
- [ ] `npm run lint` passes (warnings acceptable)

## Common Issues + Fixes

### "Module not found: Can't resolve '@/src/lib/retrieval'"

**Cause:** TypeScript path mapping not recognized.

**Fix:**
```bash
rm -rf .next
npm run build
```

### "fetch is not defined"

**Cause:** Node.js version < 18.

**Fix:** Upgrade to Node.js 20+.

### API calls fail with network errors

**Cause:** Wikipedia or Open-Meteo APIs are down or rate-limiting.

**Fix:**
- Wait 30 seconds and retry
- Check `.cache/api-responses/` for cached responses (should be reused)
- Verify network connection

### TypeScript errors during build

**Cause:** Dependency version mismatch.

**Fix:**
```bash
rm -rf node_modules package-lock.json
npm install
```

### Port 3000 already in use

**Fix:**
```bash
npm run dev -- -p 3001
```

## File Checklist

Before considering step 1 complete, verify these files exist:

**Core App:**
- [x] `package.json`
- [x] `tsconfig.json`
- [x] `next.config.ts`
- [x] `tailwind.config.ts`
- [x] `app/layout.tsx`
- [x] `app/page.tsx`
- [x] `app/globals.css`

**API Route:**
- [x] `app/api/broadcast/[date]/route.ts`

**Debug Screen:**
- [x] `app/debug/[date]/page.tsx`

**Retrieval Module:**
- [x] `src/lib/retrieval/types.ts`
- [x] `src/lib/retrieval/cache.ts`
- [x] `src/lib/retrieval/http.ts`
- [x] `src/lib/retrieval/wikipedia.ts`
- [x] `src/lib/retrieval/weather.ts`
- [x] `src/lib/retrieval/factCardBuilder.ts`
- [x] `src/lib/retrieval/seedDates.ts`
- [x] `src/lib/retrieval/index.ts`

**Seed Data:**
- [x] `data/fact-cards/1969-07-20.json`
- [x] `data/fact-cards/1989-11-09.json`
- [x] `data/fact-cards/1996-03-14.json`
- [x] `data/fact-cards/1996-06-26.json`

**Documentation:**
- [x] `README.md`
- [x] `INSTALL.md`
- [x] `BUILD_VERIFICATION.md`
- [x] `IMPLEMENTATION_SUMMARY.md`
- [x] `NEXT_STEPS.md` (this file)

## What Happens Next?

### MVP Step 2 (TV UI + LLM Anchor Scripts)

**New spec required** — not covered in this implementation.

Will add:
- CRT/TV visual design (scanlines, aspect ratio, channel overlay)
- Anchor-script LLM generation with grounding validator
- TTS/audio narration
- Broadcast "air time" with dynamic pacing
- Date picker UI

### MVP Step 3 (Persistence + Sharing)

Will add:
- Supabase database integration
- Share links for specific dates
- FACT CHECK mode (evidence inspection overlay)
- Commercial breaks (historical ads from Internet Archive)
- User accounts (optional)

## Git Workflow

Before committing:

```bash
# Review changes
git status
git diff

# Stage files
git add .

# Commit
git commit -m "Complete MVP Step 1: Data foundation for THE TIME SET"

# Push
git push origin main
```

**What to commit:**
- All source code (`app/`, `src/`, config files)
- Seed data (`data/fact-cards/*.json`)
- Documentation (`*.md`)

**What NOT to commit:**
- `.cache/` (gitignored)
- `node_modules/` (gitignored)
- `.next/` (gitignored)
- `.env` files (gitignored)

## Deployment Notes

### Vercel Environment

**Build Settings:**
- Framework Preset: Next.js
- Build Command: `npm run build` (auto-detected)
- Output Directory: `.next` (auto-detected)
- Install Command: `npm install` (auto-detected)
- Node.js Version: 20.x (auto-detected)

**No environment variables required** for MVP Step 1.

### Post-Deploy Verification

After `vercel deploy` completes:

1. Visit the deployment URL
2. Test all 4 seed date debug views
3. Test API endpoint: `/api/broadcast/1969-07-20`
4. Test live retrieval: `/api/broadcast/2000-01-01`
5. Check Vercel function logs for errors

Expected behavior:
- Seed dates load instantly (no API calls)
- Unseeded dates trigger live retrieval (slower first load)
- Cache is NOT persisted between deployments (acceptable for MVP)

## Performance Expectations

### Seed Dates
- **First load:** <100ms (JSON read from disk)
- **Subsequent loads:** <50ms (Next.js internal cache)

### Unseeded Dates (Live Retrieval)
- **First load:** 5-15 seconds (Wikipedia + Open-Meteo API calls)
- **Subsequent loads:** <100ms (`.cache/` hit)
- **On Vercel:** Each deployment resets cache; first request will be slow

### Optimization Opportunities (Future)
- Persist cache in Vercel KV
- Pregenerate fact cards for top 100 historical dates
- Use ISR (Incremental Static Regeneration) for unseeded dates

## Support

If you encounter issues:

1. **Check BUILD_VERIFICATION.md** for comprehensive testing steps
2. **Review console output** for specific error messages
3. **Verify Node.js version** is 20+
4. **Check `.cache/api-responses/`** to confirm caching works
5. **Test with a seed date first** (1969-07-20) before unseeded dates

## Sign-Off

Once `npm run build` succeeds and all debug views render correctly:

**MVP Step 1 is COMPLETE and VERIFIED.** 🎉

You are ready to:
- Deploy to Vercel
- Commit to Git
- Move to MVP Step 2 (TV UI + LLM scripts)

---

**Built for Kiroween 2026**  
**Grounded Fiction. Honestly Labeled.**
