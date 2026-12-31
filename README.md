# Citizen Buddy

[Deutsch](README.de.md)

Citizen Buddy is a companion app for Star Citizen on Windows. Plan ship loadouts, look up items and prices, find the nearest refinery and check what a crafted item will be worth, all in one window beside the game.

![Home page with search, station finder and shopping list](docs/images/home-en.png)

## What it does

- **Ship configurator:** swap components slot by slot, including turrets, gimbals and missile racks. Shows weapon DPS, shield HP and power, and puts the changed parts on your shopping list.
- **Item catalog:** more than 16,000 items with stats, filters and known stores. FPS gear has its own page.
- **Station finder:** set your rough location and the services you need. Matching places are sorted by distance.
- **Location finder:** more than 2,600 forts, outposts, caves and wrecks in Stanton, Pyro and Nyx, with guns and their range, loot spots, site plans and conditions. Filter by planet or moon, type, loot and guns. On Nyx I a traffic light rates the approach. Map data by [CMDR Quattro](https://quattrobaje3na-png.github.io/Star-Citizen-Location-Finder/).
- **Fabricator:** crafting recipes with materials and unlock missions. In the test fabricator you set the resource quality and see the resulting stats.
- **Material list:** add recipes or results from the test fabricator. The list adds up what you need, subtracts what you have and suggests the best places to mine, with as few stops as possible.
- **Mining and selling:** compare selling raw ore with refining it.
- **Mission items:** notes on where to find items for Wikelo and other missions.
- **Hangar and shopping list:** save loadouts, favourites and quantities, with backup as a file.

| Ship configurator | Item catalog |
| --- | --- |
| ![Ship configurator with outline drawing](docs/images/ship-en.png) | ![Item catalog with ship weapons](docs/images/items-en.png) |
| **Test fabricator** | **Station finder** |
| ![Test fabricator with quality sliders](docs/images/simulator-en.png) | ![Station finder with refineries near Hurston](docs/images/stations-en.png) |

The material list with the best places for everything on it:

![Material list with builds and best mining places](docs/images/materials-en.png)

The location finder with guns, loot spots and conditions:

![Location finder with forts in Nyx](docs/images/locations-en.png)

The window also fits narrow portrait screens, from 360 pixels wide:

<img src="docs/images/portrait-en.png" width="300" alt="Home page in portrait format">

The app is available in German and English. Mining, mission items and parts of other pages are still German only.

## Requirements

- Windows 10 or 11, 64-bit
- An internet connection for the first start, updates and images

## Getting started

1. Download the latest `Citizen-Buddy` ZIP from [Releases](https://github.com/Cobillion/Citizen-Buddy/releases/latest) and unpack all of it.
2. Start `Citizen Buddy.exe`. The app is not signed, so Windows may show a warning about an unknown publisher.
3. Wait while the first start downloads the game data (see [Data](#data)). After that the app also works offline, without images and without site plans you have not opened yet.

Some tips:

- **Language:** DE/EN at the top right.
- **Update data:** the app checks at start, at most every 6 hours, or when you click **Refresh**.
- **Quick commands:** `Ctrl` + `K` opens a command field, for example "Refinery" or "Search Helix".
- **Plan a ship:** open **Ship**, choose a ship, click **Search / replace** at a slot, then save the loadout.
- **Backup:** export and import your personal data under **Settings**.

## Data

Most game data is not included, neither here nor in the download, because its sources state no open license. The app loads it from the sources at the first start and stores it on your PC. The exception is the list of places for the location finder, which comes with the app. Its site plans are loaded when you open a place.

| Source | Used for |
| --- | --- |
| [StarCitizenWiki/scunpacked-data](https://github.com/StarCitizenWiki/scunpacked-data) | Ships, items, recipes |
| [Azharran/sc-unpacked-data](https://github.com/Azharran/sc-unpacked-data) | The same, while the wiki data is behind the live game version |
| [UEX](https://uexcorp.space) | Prices, stores, stations |
| [Star Citizen Location Finder](https://quattrobaje3na-png.github.io/Star-Citizen-Location-Finder/) by CMDR Quattro | Places, guns, loot spots, site plans |
| [FleetYards.net](https://fleetyards.net) | Ship views and dimensions |
| [Star Citizen Wiki](https://starcitizen.tools) | Item images, mission notes |

This is community data. Prices, availability and compatibility can differ in the game. DPS and similar totals are nominal values, not a combat simulation. Places, gun ranges and the traffic light are calculated from map data and not verified in the game. Loot spots are possible spawns, not guaranteed loot.

## Run from source

Needs [Node.js](https://nodejs.org) 22 or newer.

```powershell
npm install
npm start
```

## Privacy

Your profile stays on your PC in `%APPDATA%\citizen-buddy`. The app needs no account and no API key, and does not connect to your Star Citizen account or the game process. It contacts the sources above to load data and images.

## License

The code is under the [MIT license](LICENSE). Game data, place data, images, fonts and mission notes have their own terms, see [NOTICE.md](NOTICE.md).

Unofficial fan project, not affiliated with or endorsed by Cloud Imperium Games or Roberts Space Industries. Star Citizen and its content belong to their respective owners.
