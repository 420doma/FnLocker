<div align="center">  
  
# 🎒 FnLocker — Your Locker  
  
**Browse, filter and export your Fortnite locker from a single page.**  
  
[![Frontend](https://img.shields.io/badge/frontend-HTML%20%2B%20Vanilla%20JS-blueviolet)](#)  
[![Dependencies](https://img.shields.io/badge/dependencies-zero-success)](#)  
[![UI](https://img.shields.io/badge/UI-Italian-orange)](#)  
  
</div>  
  
---  
  
## ✨ What it does  
  
FnLocker is a lightweight web app that lets you:  
  
- 🔐 **Sign in with your Epic Games account** through the official authorization flow  
- 📊 **View your account stats** — wins, matches, eliminations, K/D, win rate  
- 🗂️ **Browse your entire locker** organized by category: Outfits, Back Blings, Pickaxes, Gliders, Contrails, Wraps, Music, Loading Screens and Emotes  
- 🔎 **Search and filter** items by name, rarity and Battle Pass ownership  
- 🎨 **Inspect every item** with details on rarity, set, introduction and all unlocked styles  
- 🖼️ **Export your locker as a PNG image** — a single section or the whole locker, with a layout generated automatically on canvas  
  
All in a single page, with no build step and no external JavaScript dependencies.  
  
---  
  
## ⚙️ How it works  
  
```mermaid  
flowchart LR  
    A["👤 User"] --> B["🔑 Epic Games Login"]  
    B --> C["📋 authorizationCode"]  
    C --> D["🖥️ Personal backend"]  
    D --> E["📦 Account + locker data"]  
    E --> F["🎨 Interactive dashboard"]  
    F --> G["🖼️ PNG export"]
1. Authentication
Click "Vai al login Epic Games" and sign in on epicgames.com
The page shows a JSON containing an authorizationCode: copy it
Paste it into the field within one minute and press "Carica il mio armadietto"
2. Browsing
Use the tabs to switch categories
Search by name, filter by rarity or Battle Pass
Click a card to open the detail view with all available styles
3. Export
From the Esporta button, choose to generate an image of the current section or the entire locker
The PNG is composed client-side on a <canvas> and downloaded automatically
4. Configuration
The app requires a personal backend that handles the authorization code exchange and fetches cosmetic data
The backend address is set from the ⚙ Settings panel and stored in the browser (localStorage)
🗂️ Project structure
File	Role
index.html	Page structure: login, dashboard, modal, settings panel
app.js	Logic: authentication, rendering, filters, modal, canvas export
style.css	Dark theme, colored rarities, responsive layout
🚀 Getting started
It's a static site: just serve the folder with any web server, for example:

npx serve .  
# or  [header-1](#header-1)
python3 -m http.server 8000
Then open the browser, set the backend address from the ⚙ settings and link your account.

Not affiliated with or endorsed by Epic Games. Fortnite is a trademark of Epic Games, Inc.
```
