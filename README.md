# Daffa · دفّة

An asset-light shipping platform: it collects a store's orders and hands each one to a driver with their own vehicle.

**Live demo:** https://daffa-mu.vercel.app

## What's inside

| Folder | Contents |
| --- | --- |
| `website/` | Public site, store dashboard, operations dashboard and the API |
| `mobile-app/` | Android and iPhone app (Expo) on the same API |

**Stack:** Next.js 16 · React 19 · TypeScript · Three.js · Drizzle ORM · Expo

## Run it

Needs Node.js 22 or newer.

```bash
cd website
npm install
npm run setup
npm run dev        # http://localhost:3000
```

Full guide (Arabic and English): [HANDOVER.md](HANDOVER.md)

> Demo build: it runs with no outside accounts, and payment is a stand-in page.

---

Built by [Eslam Raafat](https://new-portfolio-ashy-xi.vercel.app), freelance frontend developer in Egypt.
