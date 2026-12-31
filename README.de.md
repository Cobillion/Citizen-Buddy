# Citizen Buddy

[English](README.md)

Citizen Buddy ist eine Begleit-App für Star Citizen unter Windows. Du planst Schiffs-Loadouts, schlägst Items und Preise nach, findest die nächste Raffinerie und siehst, was ein selbst gebautes Item taugt. Alles in einem Fenster neben dem Spiel.

![Startseite mit Suche, Stationsfinder und Einkaufsliste](docs/images/home-en.png)

## Was die App kann

- **Schiffskonfigurator:** Bauteile Platz für Platz tauschen, auch Türme, Gimbals und Raketenracks. Zeigt Waffen-DPS, Schild-HP und Energie und setzt die geänderten Teile auf die Einkaufsliste.
- **Item-Katalog:** mehr als 16.000 Items mit Werten, Filtern und bekannten Kaufstellen. FPS-Ausrüstung hat eine eigene Seite.
- **Stationsfinder:** ungefähren Standort und gewünschte Dienstleistungen wählen. Passende Orte sind nach Entfernung sortiert.
- **Location Finder:** mehr als 2.600 Forts, Außenposten, Höhlen und Wracks in Stanton, Pyro und Nyx, mit Geschützen und Reichweite, Lootspots, Lageplänen und Gegebenheiten. Filterbar nach Planet oder Mond, Art, Loot und Geschützen. Auf Nyx I bewertet eine Ampel den Anflug. Kartendaten von [CMDR Quattro](https://quattrobaje3na-png.github.io/Star-Citizen-Location-Finder/).
- **Fabrikator:** Rezepte mit Materialien und Freischaltmissionen. Im Test-Fabrikator stellst du die Ressourcenqualität ein und siehst die Werte, die dabei herauskommen.
- **Materialliste:** Rezepte oder Ergebnisse aus dem Test-Fabrikator hinzufügen. Die Liste zählt den Bedarf zusammen, zieht deinen Vorrat ab und schlägt die besten Abbauorte mit möglichst wenigen Stopps vor.
- **Mining und Verkauf:** vergleicht den Verkauf von Roherz mit dem Raffinieren.
- **Missionsitems:** Fundhinweise für Wikelo und andere Missionen.
- **Hangar und Einkaufsliste:** Loadouts, Favoriten und Mengen speichern, mit Sicherung als Datei.

| Schiffskonfigurator | Item-Katalog |
| --- | --- |
| ![Schiffskonfigurator mit Linienzeichnung](docs/images/ship-en.png) | ![Item-Katalog mit Schiffswaffen](docs/images/items-en.png) |
| **Test-Fabrikator** | **Stationsfinder** |
| ![Test-Fabrikator mit Reglern für die Qualität](docs/images/simulator-en.png) | ![Stationsfinder mit Raffinerien bei Hurston](docs/images/stations-en.png) |

Die Materialliste mit den besten Orten für alles, was darauf steht:

![Materialliste mit Bauvorhaben und besten Abbauorten](docs/images/materials-en.png)

Der Location Finder mit Geschützen, Lootspots und Gegebenheiten:

![Location Finder mit Forts in Nyx](docs/images/locations-en.png)

Das Fenster passt auch auf schmale Bildschirme im Hochformat, ab 360 Pixel Breite:

<img src="docs/images/portrait-en.png" width="300" alt="Startseite im Hochformat">

Die App gibt es auf Deutsch und Englisch, die Bilder zeigen die englische Oberfläche. Mining, Missionsitems und Teile anderer Seiten sind bisher nur deutsch.

## Voraussetzungen

- Windows 10 oder 11, 64 Bit
- Internet für den ersten Start, Aktualisierungen und Bilder

## Erste Schritte

1. Lade die neueste `Citizen-Buddy`-ZIP unter [Releases](https://github.com/Cobillion/Citizen-Buddy/releases/latest) herunter und entpacke alles.
2. Starte `Citizen Buddy.exe`. Die App ist nicht signiert, deshalb kann Windows vor einem unbekannten Herausgeber warnen.
3. Warte, bis der erste Start die Spieldaten geladen hat (siehe [Daten](#daten)). Danach läuft die App auch offline, dann ohne Bilder und ohne Lagepläne, die du noch nicht geöffnet hast.

Ein paar Tipps:

- **Sprache:** DE/EN oben rechts.
- **Daten aktualisieren:** Die App prüft beim Start, höchstens alle 6 Stunden, oder wenn du auf **Aktualisieren** klickst.
- **Schnellbefehle:** `Strg` + `K` öffnet ein Befehlsfeld, zum Beispiel für „Raffinerie“ oder „Suche Helix“.
- **Schiff planen:** **Schiff** öffnen, ein Schiff wählen, an einem Einbauplatz ein Bauteil suchen und tauschen, dann das Loadout speichern.
- **Sicherung:** Persönliche Daten unter **Einstellungen** exportieren und importieren.

## Daten

Die meisten Spieldaten sind weder hier noch im Download enthalten, weil ihre Quellen keine offene Lizenz nennen. Die App lädt sie beim ersten Start aus den Quellen und speichert sie auf deinem PC. Ausnahme ist die Ortsliste für den Location Finder, sie liegt der App bei. Die Lagepläne lädt die App, wenn du einen Ort öffnest.

| Quelle | Wofür |
| --- | --- |
| [StarCitizenWiki/scunpacked-data](https://github.com/StarCitizenWiki/scunpacked-data) | Schiffe, Items, Rezepte |
| [Azharran/sc-unpacked-data](https://github.com/Azharran/sc-unpacked-data) | Dasselbe, solange die Wiki-Daten älter sind als die Live-Version des Spiels |
| [UEX](https://uexcorp.space) | Preise, Händler, Stationen |
| [Star Citizen Location Finder](https://quattrobaje3na-png.github.io/Star-Citizen-Location-Finder/) von CMDR Quattro | Orte, Geschütze, Lootspots, Lagepläne |
| [FleetYards.net](https://fleetyards.net) | Schiffsansichten und Maße |
| [Star Citizen Wiki](https://starcitizen.tools) | Itembilder, Fundhinweise |

Das sind Community-Daten. Preise, Verfügbarkeit und Kompatibilität können im Spiel abweichen. DPS und ähnliche Summen sind Nennwerte, keine Kampfsimulation. Orte, Schussweiten und die Ampel sind aus Kartendaten berechnet und nicht im Spiel geprüft. Lootspots sind mögliche Fundstellen, keine garantierte Beute.

## Aus dem Quellcode starten

Dafür brauchst du [Node.js](https://nodejs.org) 22 oder neuer.

```powershell
npm install
npm start
```

## Datenschutz

Dein Profil bleibt auf deinem PC unter `%APPDATA%\citizen-buddy`. Die App braucht kein Konto und keinen API-Schlüssel. Sie verbindet sich weder mit deinem Star-Citizen-Konto noch mit dem Spielprozess. Um Daten und Bilder zu laden, ruft sie die Quellen oben auf.

## Lizenz

Der Code steht unter der [MIT-Lizenz](LICENSE). Für Spieldaten, Ortsdaten, Bilder, Schriften und Fundhinweise gelten eigene Bedingungen, siehe [NOTICE.md](NOTICE.md).

Inoffizielles Fanprojekt, nicht mit Cloud Imperium Games oder Roberts Space Industries verbunden oder von ihnen unterstützt. Star Citizen und die zugehörigen Inhalte gehören ihren jeweiligen Rechteinhabern.
