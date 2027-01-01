# REGENESIS – bilder

Tolv nya bilder. **Alla är klara och inlagda** (2027-01-02). Listan och prompterna sparas för den som vill göra om någon. Tills en fil finns visar spelet en befintlig bild, så inget är trasigt (`effectiveImage` i `src/campaign/art.ts`).

**Så läggs en bild in:** spara filen på sökvägen nedan, kör `npm run campaign:voice` (uppdaterar listan över vilka bilder som finns) och checka in båda. Ingen kod behöver ändras.

## Regler för alla bilder

- JPG, sRGB, kvalitet omkring 82, under 350 kB. Ingen genomskinlighet.
- Uppdragsbilder är stående 1086 × 1448 (3:4), samma som THE FALL; 1024 × 1536 (2:3) går också bra, som uppdrag 05. Omslag är liggande 1680 × 704 och kan beskäras ur en 3:2-bild om motivet ligger i mittbandet.
- **Beskärning på mobil:** samma fil används på tre sätt: kortet i listan (brett, cirka 360 × 150, visar en remsa), briefingens topp (cirka 390 × 320) och slutscenen (hela skärmen, cirka 390 × 844, sidorna beskärs). Motivet ska
  därför ligga i mitten i sidled och i den övre halvan. Den nedre tredjedelen ska vara mörk och lugn, där ligger text. Positionen kan finjusteras med `imagePosition`.
- **Watchtower får aldrig synas**, inte som skugga, hand eller spegling. Inte heller bakom den öppna dörren i uppdrag 15.
- Inga ansikten, inga namn eller skyltar, ingen text i bilden. Ingenting som låser platsen till en viss stad.
- Inget blod, inga kroppar. Det som hänt syns på det som lämnats kvar.
- Bilden till ett låst uppdrag visas grå och mörk i listan. Den får ändå inte avslöja något, därför är 14 och 15 tomma på människor.

Gemensam inledning till varje prompt:

> Photorealistic cinematic still, muted teal and cold grey palette with one warm light source, overcast Nordic light, heavy atmosphere, natural film grain, no text, no logos, no gore, no identifiable faces.

## Översikt

| Prio | Fil (`public/campaign/…`) | Visas | Upplösning | Referensbild |
|---|---|---|---|---|
| 1 | `ground-zero/mission-06.jpg` | Uppdrag 06 BACK INSIDE: kort, briefing, slutscen | 1086 × 1448 (3:4) | `the-fall/mission-03.jpg` |
| 1 | `ground-zero/mission-07.jpg` | Uppdrag 07 THE RESEARCH LOGS | 1086 × 1448 (3:4) | – |
| 1 | `ground-zero/mission-08.jpg` | Uppdrag 08 THE PURSUIT | 1086 × 1448 (3:4) | `the-fall/mission-05.jpg` |
| 1 | `ground-zero/mission-09.jpg` | Uppdrag 09 THE BLOCKADE. Bakom inspelningen, kampanjens viktigaste scen | 1086 × 1448 (3:4) | – |
| 1 | `ground-zero/mission-10.jpg` | Uppdrag 10 PATIENT ZERO | 1086 × 1448 (3:4) | `ground-zero/mission-07.jpg` |
| 2 | `ground-zero/cover.jpg` | Kapitelkort och huvud för GROUND ZERO | 1680 × 704 (21:9) | `the-fall/cover.jpg` |
| 1 | `the-last-hope/mission-11.jpg` | Uppdrag 11 THE TRAIL | 1086 × 1448 (3:4) | – |
| 1 | `the-last-hope/mission-12.jpg` | Uppdrag 12 THE RACE | 1086 × 1448 (3:4) | `the-fall/mission-04.jpg` |
| 1 | `the-last-hope/mission-13.jpg` | Uppdrag 13 THE FARMHOUSE | 1086 × 1448 (3:4) | `the-fall/mission-02.jpg` |
| 1 | `the-last-hope/mission-14.jpg` | Uppdrag 14 THE TRANSMISSION | 1086 × 1448 (3:4) | – |
| 1 | `the-last-hope/mission-15.jpg` | Uppdrag 15 DAWN, slutscenen och CAMPAIGN COMPLETE | 1086 × 1448 (3:4) | `the-fall/mission-01.jpg` |
| 2 | `the-last-hope/cover.jpg` | Kapitelkort och huvud för THE LAST HOPE | 1680 × 704 (21:9) | `ground-zero/cover.jpg` |

Prio 1 behövs före lansering av kapitlet. Prio 2 kan vänta. Börja med 15, 09 och 06: de bär slutet, vändpunkten och kapitlets första intryck.

## Prompter

### `ground-zero/mission-06.jpg`

- **Sökväg:** `public/campaign/ground-zero/mission-06.jpg`
- **Visas:** Uppdrag 06 BACK INSIDE: kort, briefing, slutscen
- **Format:** JPG, 1086 × 1448, 3:4, ingen genomskinlighet
- **Motivets plats:** Porten i mitten, övre halvan
- **Referens för stil:** `public/campaign/the-fall/mission-03.jpg`

> Exterior of a municipal building used as an emergency shelter, abandoned for two days. The steel gate has been forced and hangs open. Packed bags and a child's blanket left along the wall. Dark windows, one emergency lamp still glowing inside. Wet asphalt, no people.

### `ground-zero/mission-07.jpg`

- **Sökväg:** `public/campaign/ground-zero/mission-07.jpg`
- **Visas:** Uppdrag 07 THE RESEARCH LOGS
- **Format:** JPG, 1086 × 1448, 3:4, ingen genomskinlighet
- **Motivets plats:** Skrivbordet i mitten
- **Referens för stil:** THE FALL:s uppdragsbilder

> Interior of a small research office left in a hurry. Filing cabinets pulled open, papers across the floor, a desk lamp still on, an old dictation machine on the desk. Through the window blinds the blurred outline of a figure standing still outside.

### `ground-zero/mission-08.jpg`

- **Sökväg:** `public/campaign/ground-zero/mission-08.jpg`
- **Visas:** Uppdrag 08 THE PURSUIT
- **Format:** JPG, 1086 × 1448, 3:4, ingen genomskinlighet
- **Motivets plats:** Luckan i övre halvan, löparen nedanför
- **Referens för stil:** `public/campaign/the-fall/mission-05.jpg`

> A lone runner seen from behind, small in the frame, carrying a hard transport case toward a half-open steel roller shutter set into a concrete hillside. Light spills out from under the shutter. Behind, out of focus, a dense group of dark figures. Dusk, dust in the air.

### `ground-zero/mission-09.jpg`

- **Sökväg:** `public/campaign/ground-zero/mission-09.jpg`
- **Visas:** Uppdrag 09 THE BLOCKADE. Bakom inspelningen, kampanjens viktigaste scen
- **Format:** JPG, 1086 × 1448, 3:4, ingen genomskinlighet
- **Motivets plats:** Korridorens ljuspunkt i övre tredjedelen, mörk nedre halva
- **Referens för stil:** THE FALL:s uppdragsbilder

> Long concrete corridor in an old underground shelter. The emergency lights are coming back one by one, the far end bright, the near end still black. Heavy pipes along the ceiling, an old wall-mounted loudspeaker in the foreground. Empty, still, waiting.

### `ground-zero/mission-10.jpg`

- **Sökväg:** `public/campaign/ground-zero/mission-10.jpg`
- **Visas:** Uppdrag 10 PATIENT ZERO
- **Format:** JPG, 1086 × 1448, 3:4, ingen genomskinlighet
- **Motivets plats:** Byggnaden i övre halvan
- **Referens för stil:** `public/campaign/ground-zero/mission-07.jpg`

> Exterior of a modern research facility in a forest clearing at night. Low concrete and glass building, gates standing open, empty yard, red emergency lighting behind the windows. One loading dock door is open at the side. No signs, no lettering.

### `ground-zero/cover.jpg`

- **Sökväg:** `public/campaign/ground-zero/cover.jpg`
- **Visas:** Kapitelkort och huvud för GROUND ZERO
- **Format:** JPG, 1680 × 704, 21:9, ingen genomskinlighet
- **Motivets plats:** Motivet till höger om mitten, vänster tredjedel lugn för text
- **Referens för stil:** `public/campaign/the-fall/cover.jpg`

> Wide view of a sealed city district at first light, seen from a hill. Smoke from a few places, no moving traffic, a helicopter's landing light far away. In the middle distance a low research building with red emergency light.

### `the-last-hope/mission-11.jpg`

- **Sökväg:** `public/campaign/the-last-hope/mission-11.jpg`
- **Visas:** Uppdrag 11 THE TRAIL
- **Format:** JPG, 1086 × 1448, 3:4, ingen genomskinlighet
- **Motivets plats:** Trädhuset i övre halvan
- **Referens för stil:** THE FALL:s uppdragsbilder

> An abandoned wooden treehouse high in a pine forest, seen from the ground. Rope ladder pulled half up, a dark doorway, a wire antenna taped to a branch. Soft grey morning light between the trunks. Quiet rather than frightening. No people.

### `the-last-hope/mission-12.jpg`

- **Sökväg:** `public/campaign/the-last-hope/mission-12.jpg`
- **Visas:** Uppdrag 12 THE RACE
- **Format:** JPG, 1086 × 1448, 3:4, ingen genomskinlighet
- **Motivets plats:** Stationen i övre halvan, mörk nedre tredjedel
- **Referens för stil:** `public/campaign/the-fall/mission-04.jpg`

> A small concrete relay station with a tall mast on a bare ridge, storm light behind it. A rusty siren horn on the mast. On the slopes below, scattered dark figures all walking uphill toward it.

### `the-last-hope/mission-13.jpg`

- **Sökväg:** `public/campaign/the-last-hope/mission-13.jpg`
- **Visas:** Uppdrag 13 THE FARMHOUSE
- **Format:** JPG, 1086 × 1448, 3:4, ingen genomskinlighet
- **Motivets plats:** Fönstret i mitten
- **Referens för stil:** `public/campaign/the-fall/mission-02.jpg`

> An isolated wooden farmhouse at night in open fields. One window with a thin line of warm light behind boards. Trampled grass and dark figures turning away from the house toward something out of frame. Far off a helicopter light.

### `the-last-hope/mission-14.jpg`

- **Sökväg:** `public/campaign/the-last-hope/mission-14.jpg`
- **Visas:** Uppdrag 14 THE TRANSMISSION
- **Format:** JPG, 1086 × 1448, 3:4, ingen genomskinlighet
- **Motivets plats:** Utrustningen i mitten, stolen tom eller utanför bild
- **Referens för stil:** THE FALL:s uppdragsbilder

> An old long-range radio transmitter in a concrete room, seen from behind an empty operator's chair pushed aside. Glowing dials, a microphone on a stand, a mug, handwritten notes turned away from view. At the edge of the frame a steel door with furniture stacked against it. No person, no shadow of a person.

### `the-last-hope/mission-15.jpg`

- **Sökväg:** `public/campaign/the-last-hope/mission-15.jpg`
- **Visas:** Uppdrag 15 DAWN, slutscenen och CAMPAIGN COMPLETE
- **Format:** JPG, 1086 × 1448, 3:4, ingen genomskinlighet
- **Motivets plats:** Dörren i mitten, mörk nedre halva för text
- **Referens för stil:** `public/campaign/the-fall/mission-01.jpg`

> A heavy steel door in a raw concrete wall, standing open, seen from outside. Warm first sunlight falls across the threshold into a dark room. A bent iron bar lies on the ground. Nobody is visible inside and nobody in the doorway.

### `the-last-hope/cover.jpg`

- **Sökväg:** `public/campaign/the-last-hope/cover.jpg`
- **Visas:** Kapitelkort och huvud för THE LAST HOPE
- **Format:** JPG, 1680 × 704, 21:9, ingen genomskinlighet
- **Motivets plats:** Motivet till höger, vänster tredjedel lugn
- **Referens för stil:** `public/campaign/ground-zero/cover.jpg`

> Wide view over forest and fields at dawn. A ridge with a mast to the right, the first sun behind it, mist in the valley, a single helicopter low over the trees. Hopeful, still cold.

## Föreslagna motiv som inte fick en egen bild

| Motiv | Beslut |
|---|---|
| NEXAGEN inifrån | Uppdrag 10 visar utsidan. Insidan berättas med ljud och skulle avslöja mer än radion gör |
| Nödsändarutrustning och Watchtowers radiorum | Samma bild, uppdrag 14. Stolen är tom |
| Kampanj slutförd | Uppdrag 15:s bild bakom texten. En egen segerbild skulle bryta tonen |
| Helikopterns avfärd i 13 | `public/img/heli-landed.jpg` används redan och passar |

## Befintliga bilder som återanvänds

THE FALL:s omslag och fem uppdragsbilder är oförändrade. `heli-landed.jpg`, `safehouse.jpg`, `out-of-time.jpg`, `hero-v2.jpg` och `backdrop.jpg` används som reserv i kapitel 2 och 3.
