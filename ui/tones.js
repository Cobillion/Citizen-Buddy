'use strict';
// Farbfamilien: Jeder Bereich, jede Kategorie und jede Art von Kennwert hat eine feste Farbe (Farben in style.css).
const pageTones={home:'cyan',hangar:'blue',fps:'red',catalog:'teal',mining:'gold',fabricator:'amber',missions:'violet',stations:'green',locations:'cyan',saved:'blue',shopping:'amber',settings:'cyan'};
const serviceTones={refinery:'gold',weapons:'red',components:'blue',medical:'green',repair:'amber',refuel:'violet',cargo:'teal',ships:'cyan',rental:'cyan',shops:'teal'};
const categoryTones=Object.fromEntries(Object.entries({
 red:['Schiffswaffen','Handwaffen','Raketen','Raketenaufhängungen','Bomben & Minen','Granaten & Signalmittel','Munition & Magazine','Türme & Aufhängungen','Waffenaufhängungen','EMP & Quantum-Sperre'],
 blue:['Schilde','Helme','Brustrüstung','Armrüstung','Beinrüstung','Schiffspanzerung','Gegenmaßnahmen'],
 violet:['Quantum-Antriebe','Jump-Antriebe','Triebwerke','Undersuits','Kleidung','Lackierungen','Missionsgegenstände'],
 amber:['Kraftwerke','Batterien & Chips','Werkzeuge','Werkzeugaufsätze','Werkzeugarme','Tanks & Treibstoff','Waffenaufsätze'],
 gold:['Mining-Laser','Mining-Module','Rohstoffe','Salvage-Köpfe','Salvage-Module','Währung'],
 green:['Medizin','Verpflegung','Verbrauchsmaterial','Lebenserhaltung'],
 teal:['Rucksäcke','Radar','Gadgets','Persönliche Geräte','Fracht & Behälter','Traktorstrahlen','Schiffsmodule'],
 cyan:['Schiffe & Fahrzeuge','Fahrzeug-Datensätze','Kühler'],
}).flatMap(([t,list])=>list.map(c=>[c,t])));
const categoryTone=c=>'t-'+(categoryTones[c]||'teal');
const itemTone=i=>i&&sm?.has(i.id)?'t-cyan':categoryTone(i?.category);
const valueTones=[[/DPS|Schaden|Damage|Feuerrate|Fire rate|Laserleistung|Laser power/,'red'],[/Schutz|Protection|Schild|Shield|Haltbarkeit|Durability|Regeneration/,'blue'],[/Quantum|SCM|Tempo|Speed|Ladezeit|Spool|Abkling|Cooldown|Aufschalt|Lock/,'violet'],[/Leistung|Output|Strom|Power|Verbrauch|Fuel|Signatur|signature/,'amber'],[/Mining|Preis|Price/,'gold'],[/Stauraum|Storage|Fracht|Cargo|Magazin|Magazine|Kapazität|Capacity/,'teal'],[/Strahlung|Radiation|Nährwert|Nutrition|Wirkung|Effects/,'green']];
const valueTone=k=>'t-'+(valueTones.find(([r])=>r.test(k))?.[1]||'cyan');