# OUTBREAK: RADIO SILENCE – manus

*Someone is listening.*

Utkast 1. Inget av detta är byggt, inspelat eller fälttestat. Speltext på engelska, allt annat på svenska.

**Innehåller hela berättelsen, även hemligheten.** Sidor, kort och briefingar i spelet får inte avslöja den (se *Regler för texten*).

## Berättelsen på en minut

Du vaknar ensam i ett skyddsrum. En man på radion, Echo, leder dig ut och räddar ditt liv, flera gånger. Han är varm, duktig och rolig.
Platserna han skickar dig till har andra besökt före dig. Ingen av dem kom tillbaka.

Echo har en dotter, Lucy, instängd i en skola. Han använder överlevande för att dra bort de smittade från henne. Du är den åttonde.
Han håller dig vid liv för att han behöver dig, och han har börjat tycka om dig. Båda sakerna är sanna.

När du vet det springer du ändå, en gång till, för hennes skull. Till slut gör Echo själv det han har bett alla andra göra.

## Personerna

| Roll | Vem | Röst |
|---|---|---|
| **Du** | Överlevande. Talar aldrig, beskrivs aldrig. | – |
| **ECHO** | Nattoperatör på räddningscentralen, pappa, drygt fyrtio. Sitter instängd i centralens reservstation med kameror, radio och larmsystem. Varm, snabb, självironisk. Blir lugnare ju värre det är. | Ny |
| **MARA** | Drygt trettio. Torr, försiktig, arg utan att höja rösten. Lovar aldrig något. Ger aldrig order. | Ny |
| **LUCY** | Elva år. Rakt på sak. Inte rädd för mörkret, trött på att vänta. Hörs i få repliker. | Ny |
| **TOMAS** | Maras bror. Hörs bara på en inspelning. | Ny, två korta repliker |
| **BERÄTTAREN** | Samma som i REGENESIS. Vet inget som spelaren inte strax får veta. | Finns |

Från REGENESIS hörs Watchtower och mannen från källaren i var sin gammal inspelning (06). De återanvänds, inga nya tagningar.

## Det som är sant

- **Sju före dig.** Tre bodde i huset i 04. Tomas och Mara var två till. De två sista får inga namn. Bara Mara lever.
- **Den allra första sa nej.** Echo bad honom ärligt om hjälp. Han gick därifrån. Efter det slutade Echo be.
- **Varför inte en siren?** Larmen i distriktet saknar ström tills du själv ger dem den (04 och 10). Dessutom samlar en siren de smittade på *en* plats. En människa leder dem *bort*.
- **Högtalaren.** På reservstationens eget tak finns en högtalare med egen ström. Den har fungerat sedan första dagen. Echo nämner den först i 11.
- **Varför Echo tystnar i 05.** Han försöker hitta någon annan att skicka. Han vill inte att det ska vara du.
- **Vad Lucy vet.** Hon tror att alla som sprungit har erbjudit sig. Ingen rättar henne.
- **Varningen.** De elva i REGENESIS ropade "Don't send anyone else" dag 2, 14.50. Watchtower hörde det aldrig. Echo hörde det och teg, för ett svar hade avslöjat honom.

### Echos lögner
Han ljuger så sällan han kan. Spelaren ska kunna gå tillbaka och räkna dem.
1. "Nineteen hours." (01)
2. Att den korta vägen är blockerad (03).
3. Strömavbrottet (06).

Allt annat är sant men ofullständigt. "Whatever happened in that house happened before I found you" är ordagrant sant.

### Tidslinje
| När | Vad | Uppdrag |
|---|---|---|
| Dag 1 | Sirenerna. Evakueringen av skolan kollapsar, Lucy blir kvar. Echo blir instängd. Den förste säger nej | – |
| Dag 1–4 | De sju skickas ut | 06, 07 |
| Dag 2, 14.50 | Varningen från NEXAGEN | 06 |
| Dag 4–5 | Du vaknar. Echo hjälper dig | 01–04 |
| Dag 5–6 | Echo tystnar. Mara. Inspelningarna, kartorna, skolan | 05–08 |
| Dag 6–7, natt | Lucy hämtas ut. Echo sätter på sin högtalare | 09–11 |
| Dag 7, före gryningen | Radion tystnar | 12 |

Samma natt skickar Watchtower ut Elenas data (REGENESIS 14). Ingen i den här kampanjen vet om det.

## Radion av eller på

Från och med uppdrag 05 finns knappen **ECHO: ON / OFF** på spelskärmen.

- **OFF:** Echos repliker under uppdraget hörs och visas inte. Du förlorar hans varningar om var de smittade är.
- **Alltid kvar:** mål, karta, smittvarning, platsvarning, Mara och Lucy. Inget uppdrag blir omöjligt eller obegripligt.
- **Slutscener spelas alltid.** Löpningen är över och radion ligger framför dig.
- Spelet kommenterar aldrig valet, belönar det inte och frågar inte varför. Bara Echo märker det:

| Id | När | ECHO säger | Regi |
|---|---|---|---|
| `rs-radio-back-1` | påslagen första gången | "There you are. … I thought I'd lost you." | Han menar det. |
| `rs-radio-back-2` | påslagen första gången i kapitel 3 | "You switched me off. … That's fair." | Utan förebråelse. |

---

# CHAPTER 1 – THE VOICE

*Would you trust a stranger?*

**Korttext:** You are alone, and someone is on the radio. Four missions on foot, wherever you are.

## 01 IS ANYBODY THERE?
*Someone on the radio* · en plats, få smittade · cirka 15 min · intensitet 4

**Briefing**
> You wake up in a shelter built for two hundred people. You are the only one in it.
>
> There is a radio on the table beside you. It is switched on.
>
> Something is at the main door. It is not knocking.

**Objective:** Get away from the shelter and reach the fire station.

| Id | När | Vem | Replik | Regi |
|---|---|---|---|---|
| `rs-m01-hello` | start | ECHO | "Hello? … Is anybody there? I can hear you breathing. Please don't switch this off." | Har sagt det många gånger. Hoppas ändå. |
| `rs-m01-go` | direkt efter | ECHO | "Okay. Okay, good. That door's not going to hold. There's a fire station on your map. Get yourself there, and I'll stay with you." | Nattoperatören tar över. Lugn. |
| `rs-m01-name` | 90 s | ECHO | "Call me Echo. It's not my name, it's what it says on the console. You don't have to talk. I talk enough for two." | Lätt. |
| `rs-m01-hunt` | första upptäckten | ECHO | "One of them's seen you. Don't panic. Change direction and keep moving." | Kort och säker. |
| `rs-m01-contact` | kontakt | ECHO | "It's right on you. Move!" | Fara. |
| `rs-m01-nights` | halva vägen | ECHO | "I worked nights at the rescue centre. People ring, and you tell them what to do until somebody comes. … Well. I can still do the first part." | Skämtet dör på slutet. |
| `rs-m01-near` | 200 m kvar | ECHO | "Two hundred metres. The side door's open. Pull it shut behind you." | Andas själv snabbare. |
| `rs-m01-late` | tiden ute | ECHO | "They've closed in around the station. Find somewhere to hide. We'll try again." | Saklig. |
| `rs-m01-caught` | tagen | ECHO | "No. No, no. … Hello? Are you there?" | Sedan vrids bruset långsamt ner. Någon sänker volymen. |

**Slutscen**
- [A heavy door. A bolt.]
- **ECHO** `rs-m01-in`: "You're in. … You're really in." *(Andas ut. Äkta.)*
- [Silence, 1.5 s]
- **ECHO** `rs-m01-nineteen`: "I haven't heard another living person in nineteen hours." *(Spela det som sant.)*
- **ECHO** `rs-m01-sleep`: "Get some sleep. I'll be here. I'm always here." *(Tröst nu. Något annat senare.)*

**Debriefing**
> You sleep between two fire engines, with the radio beside your head. Every time you wake, there is a faint hiss. He has not switched off.

## 02 KEEP MOVING
*Food, water, a battery* · tre platser i valfri ordning och tillbaka · cirka 20 min · intensitet 5

**Briefing**
> There is nothing to eat in the fire station. The battery in the radio is nearly flat.
>
> Echo knows where to look. He has had plenty of time to study the cameras.

**Objective:** Collect food, water and a battery, in any order. Then return to the fire station.

| Id | När | Vem | Replik | Regi |
|---|---|---|---|---|
| `rs-m02-start` | start | ECHO | "Morning. Food, water, and a battery for that radio. Any order you like, but I'm fond of the battery." | Glad att du är kvar. |
| `rs-m02-cook` | 3 min | ECHO | "I can't cook, by the way. I can burn pancakes on one side and leave the other side raw. Somebody I know calls it my signature dish." | Varmt. Sista meningen kommer en aning för snabbt. |
| `rs-m02-first` | första målet | ECHO | "That's one. See? You're good at this." | |
| `rs-m02-hunt` | första upptäckten | ECHO | "Don't stop. Don't look back. I've got you." | All värme borta, bara säkerhet. **Spela in exakt så att den kan användas igen.** |
| `rs-m02-clear` | 40 s efter upptäckten | ECHO | "Breathe. … You did that, not me." | Lättad. |
| `rs-m02-contact` | kontakt | ECHO | "Get away from it! Now!" | Fara. |
| `rs-m02-last` | sista målet, före återvägen | ECHO | "That's everything. Come on home." | "Home" glider ur honom. |
| `rs-m02-late` | tiden ute | ECHO | "It's getting too crowded out there. Come in. We'll go again." | |
| `rs-m02-caught` | tagen | ECHO | "Come on. Come on, answer me. …" | Bruset vrids ner. |

**Slutscen**
- [The bolt. A tin being opened.]
- **ECHO** `rs-m02-eat`: "What did you get? … No, don't tell me. I've had crackers for three days." *(Skrattar lite.)*
- [Silence, 2 s]
- **ECHO** `rs-m02-company`: "This is nice. Having someone." *(Liten, oplanerad. Det är sant, och det är problemet.)*

**Debriefing**
> The new battery will last for days. Echo says there is a better place than this, further out. He will find you a way there.

## 03 THE LONG WAY HOME
*The short road is blocked* · två platser i ordning, växande hord bakom · cirka 25 min · intensitet 7

**Briefing**
> There is a petrol station on the far side of the district, with a cellar and a steel door.
>
> The short road is blocked, Echo says. He wants you to go by the water tower first.

**Objective:** Go to the water tower, then to the petrol station. Keep the infected behind you.

*Designregel: smittade ansluter bakifrån i tre omgångar. Spelet säger inget om att det är bra eller dåligt. Rutten sparas för uppdrag 07.*

| Id | När | Vem | Replik | Regi |
|---|---|---|---|---|
| `rs-m03-start` | start | ECHO | "Water tower first, then the petrol station. I know it's the long way. The short one's blocked. Trust me on this." | Inövat. En ton för lätt. |
| `rs-m03-pace` | 4 min | ECHO | "You don't have to sprint. A steady pace is fine. Let them… just keep them where you can hear them." | Rättar sig mitt i. |
| `rs-m03-tower` | framme vid vattentornet | ECHO | "That's the tower. Good. Now the petrol station, and don't rush it." | Koncentrerad på något annat. |
| `rs-m03-many` | andra omgången | ECHO | "How many is that behind you? … Good. That's good. … I mean, you're doing good." | Räknar tyst i pausen. Felsägningen ska gå att missa. |
| `rs-m03-sorry` | tredje omgången | ECHO | "I know. I know it's a lot of them. I'm sorry. Not much further." | Han ber om ursäkt på riktigt. |
| `rs-m03-contact` | kontakt | ECHO | "Too close! Get some distance!" | Fara. |
| `rs-m03-near` | 200 m kvar | ECHO | "There's the sign. Steel door, round the back. Go!" | |
| `rs-m03-late` | tiden ute | ECHO | "Leave it. Leave it, get inside somewhere. We'll do it again tomorrow." | |
| `rs-m03-caught` | tagen | ECHO | "I'm sorry. … I'm so sorry." | Bruset vrids ner. Snabbare än förut. |

**Slutscen**
- [A steel door. Hands against the outside of it. Then fewer.]
- **ECHO** `rs-m03-stay`: "Stay quiet. Let them lose interest. They'll wander about out there for a day or two." *(Han vet exakt hur länge.)*
- [Silence, 1.5 s]
- **ECHO** `rs-m03-thanks`: "Thank you." *(Det finns inget att tacka för. Han hör det själv.)*
- **ECHO** `rs-m03-trust`: "For trusting me, I mean. Sleep well." *(Lagar det.)*

**Debriefing**
> By evening the street outside is full of them. They followed you all the way across the district.
>
> The streets you left behind must be almost empty.

## 04 THE EMPTY HOUSE
*Somebody should be here* · sök ett hus, starta ett relä · cirka 25 min · intensitet 6

**Briefing**
> There should be three people in a house nearby, Echo says. He talked to them some days ago, and then he lost the signal.
>
> An old radio relay stands not far from there. With that running, he could hear them again.

*Echo säger "lost the signal". Det är sant. Han säger inte vad han tror att det betyder.*

**Objective:** Find the house and look for the three people. Then start the radio relay.

| Id | När | Vem | Replik | Regi |
|---|---|---|---|---|
| `rs-m04-start` | start | ECHO | "Three people, in a house. Look for a green door. They had a radio like yours. If they're there, tell them… tell them it's good to hear them." | Vet redan. Hoppas att han har fel. |
| `rs-m04-house` | framme vid huset | ECHO | "That's the one. Go round it. Is there a light on?" | Nästan viskar. |
| `rs-m04-table` | sökningen klar | ECHO | "Plates on the table. … Nobody? No. All right." | Inte förvånad. |
| `rs-m04-wall` | 15 s senare | ECHO | "What's that on the wall? The camera's no good from here. … What does it say?" | Skärmen visar: **HE CAN SEE US.** |
| `rs-m04-alone` | 40 s senare | ECHO | "People come apart when they're alone too long. Whatever happened in that house, it happened before I found you." | Ordagrant sant. |
| `rs-m04-relay` | reläet börjar starta | ECHO | "There's the relay. It'll make a racket when it starts. Stay near it until it catches." | Tacksam för ett nytt ämne. |
| `rs-m04-contact` | kontakt | ECHO | "Behind you! Move!" | Fara. |
| `rs-m04-late` | tiden ute | ECHO | "It won't start in time. Get away from there. We'll come back to it." | |
| `rs-m04-caught` | tagen | ECHO | "Not you. … Please, not you." | Bruset vrids inte ner den här gången. |

**Slutscen**
- [The relay hums. The hiss on the radio clears.]
- [Another voice, breaking up.]
- **MARA** `rs-m04-online`: "Hello? Whoever started that relay. Can you hear me?" *(Snabbt. Hon vet att hon har sekunder.)*
- **MARA** `rs-m04-called`: "Are you talking to a man called Echo?" *(Varje ord för sig.)*
- **MARA** `rs-m04-turn`: "Listen to me. That house, the three people who…" *(Klipps av bruset.)*
- [Heavy static. Silence, 2 s]
- **ECHO** `rs-m04-sorry`: "Sorry about that. Lost you for a second." *(Som vanligt. För mycket som vanligt.)*
- [Silence, 2.5 s]
- **ECHO** `rs-m04-hear`: "Did you hear anything?" *(Vänligt. Han väntar.)*
- [Silence, 3 s. He does not ask again.]

**THE VOICE – CHAPTER COMPLETE**
> There were four plates on the table in the house with the green door. Three people lived there.
>
> The fourth plate was clean.

*Den fjärde tallriken väntade på den hjälp Echo hade lovat dem.*

---

# CHAPTER 2 – THE LIE

*How many came before you?*

**Korttext, synlig först när kapitel 1 är klart:** The voice has gone quiet. Another one has not.

## 05 DEAD AIR
*Nobody is listening* · håll dig vid liv, nå sedan en dörr · cirka 20 min · intensitet 7

**Briefing**
> Echo has not answered since last night.
>
> You have tried every channel. There is only the hiss.
>
> The petrol station is surrounded. You have to leave, and nobody is going to tell you where to go.

**Objective:** Stay alive without help. Find somewhere to hide.

*Designregel: ingen musik och ingen radio de första två tredjedelarna. Spelets egna varningar hörs som vanligt. Inget mål på kartan förrän Mara talar.*

| Id | När | Vem | Replik | Regi |
|---|---|---|---|---|
| – | start | – | *(brus)* | |
| `rs-m05-listen` | 65 % av tiden | MARA | "Don't answer. Just listen. I've been watching you walk about for ten minutes, and you're still alive, so you're either lucky or good." | Låg röst, nära mikrofonen. |
| `rs-m05-door` | 75 %, dörren öppnas | MARA | "There's a door on your map now. It's a laundry. It's unlocked until I change my mind." | |
| `rs-m05-own` | 50 s senare | MARA | "I'm not going to tell you which way to go. You've got eyes." | Skillnaden mot Echo, i en mening. |
| `rs-m05-contact` | kontakt (efter 65 %) | MARA | "It's on you. Go!" | Fara. |
| `rs-m05-late` | tiden ute | MARA | "I've had to lock it. … I'm sorry. Try again." | Hatar att säga det. |
| `rs-m05-caught` | tagen | MARA | "Damn it. … Damn it." | Tyst. |

**Slutscen**
- [A lock. Two people breathing.]
- **MARA** `rs-m05-mara` *(ren röst, i samma rum)*: "Mara. I'd shake your hand, but I've stopped doing that."
- **MARA** `rs-m05-hours`: "Nineteen hours. That's what he told you, isn't it? That he hadn't heard a living soul in nineteen hours." *(Inte en fråga.)*
- [Silence, 2 s]
- **MARA** `rs-m05-me-too`: "He told me nineteen, too." *(Tar ingen glädje i det.)*
- **MARA** `rs-m05-switch`: "There's a switch on the side of that radio. I don't suppose he ever mentioned it." *(Knappen ECHO: ON / OFF visas för första gången.)*

**Debriefing**
> Mara does not ask you to believe her. She says the old exchange boxes record every call on their own. There are three within walking distance.
>
> You can hear it for yourself.

## 06 THE RECORDINGS
*Every call was kept* · tre platser i valfri ordning, smyg · cirka 25 min · intensitet 6

**Briefing**
> Three exchange boxes, in three streets. Each has recorded every radio call since the first day.
>
> Mara will listen with you. Whether Echo does is up to you.

**Objective:** Copy the recordings from the three exchange boxes. The infected do not know you are there.

*Med Echo avstängd hörs bara Mara. Inspelningarna spelas i den ordning spelaren hämtar dem, oberoende av plats.*

| Id | När | Vem | Replik | Regi |
|---|---|---|---|---|
| `rs-m06-back` | start | ECHO | "Hey. It's me. Sorry, I had no power all night. Are you all right? … I was worried." | Strömmen är en lögn. Oron är det inte. |
| `rs-m06-start` | 20 s senare | MARA | "Grey boxes, about waist height. They haven't noticed you, so take it slowly." | |
| `rs-m06-copy` | första kopieringen börjar | MARA | "It's copying. Stay near it. Keep walking if that's easier." | |
| `rs-m06-rec1` | första klar | ECHO (inspelning) | "I haven't heard another living person in nineteen hours." | **Exakt samma tagning som `rs-m01-nineteen`.** |
| `rs-m06-rec1-date` | direkt efter | MARA | "That's from the second day." | |
| `rs-m06-rec2` | andra klar | ECHO (inspelning) | "Before you go, leave one radio on the table in the shelter. Switched on. There's someone asleep in there. … No, don't wake them." | Praktisk, vänlig. |
| `rs-m06-rec2-you` | 4 s senare | MARA | "That was you. Asleep." | |
| `rs-m06-what` | 60 s senare | ECHO | "You're near the exchange. What are you doing over there?" | Försöker låta nyfiken. |
| `rs-m06-contact` | kontakt | MARA | "It's seen you! Get out of there!" | Fara. |
| `rs-m06-late` | tiden ute | MARA | "Leave them. They've been there four days, they'll be there tomorrow." | |
| `rs-m06-caught` | tagen | MARA | "Are you there? … Say something. Anything." | Rädd för första gången. |

**Slutscen** – den tredje inspelningen
- [A tape clicks on.]
- **ECHO** (inspelning) `rs-m06-same`: "Don't stop. Don't look back. I've got you." *(Exakt samma tagning som `rs-m02-hunt`.)*
- **TOMAS** (inspelning) `rs-m06-clear`: "They're everywhere! You said this road was clear!" *(Springer.)*
- **TOMAS** (inspelning) `rs-m06-echo`: "Echo? … Echo!"
- [The hiss on the recording gets quieter. Someone has turned a knob.]
- [Silence, 3 s]
- **MARA** `rs-m06-tomas`: "That's Tomas." *(Platt.)*
- **MARA** `rs-m06-brother`: "That's my brother." *(Hon har aldrig hört den förut.)*
- [Silence, 2 s. The tape goes on by itself.]
- **WATCHTOWER** (inspelning, ur `tf-m02-start`): "Runner Seven, this is Watchtower." *(Svagt, en annan kanal.)*
- **SURVIVOR** (inspelning, återanvänd `ground-zero`, varningen): "Don't send anyone else. Please. Whoever's listening. Don't send anyone else."
- **ECHO** (inspelning) `rs-m06-received`: "Second day, ten to three. Received. … Not passed on." *(För loggen. Skäms.)*

**Debriefing**
> Somebody called for help, and somebody heard. He wrote down the time, and told no one. To answer would have been to show that he was there.
>
> Mara plays the end of her brother's recording once more. Then she puts out the map.

*För den som inte spelat REGENESIS är det här främlingar som Echo svek. Det räcker.*

## 07 THE PATTERN
*Every road leads away* · tre utsiktspunkter, stanna och räkna · cirka 25 min · intensitet 7

**Briefing**
> Echo sent every one of them somewhere different. A tower, a petrol station, a house, a bridge.
>
> Mara wants to know what is in the place he never mentions.

**Objective:** Go to the three lookout points, and mark where the infected are gathering.

| Id | När | Vem | Replik | Regi |
|---|---|---|---|---|
| `rs-m07-start` | start | MARA | "Three places with a view. Stop, look, count. I'll draw it up as you go." | Arbete hjälper. |
| `rs-m07-know` | 2 min | ECHO | "You're with Mara. It's all right, I can see the two of you. … I'm glad she's alive. You don't have to believe that." | Ingen maskering längre, men inte hela sanningen. |
| `rs-m07-first` | första punkten | MARA | "Nothing to the north? At all? … That's odd. There were hundreds." | |
| `rs-m07-middle` | andra punkten | MARA | "It's like a hole in the map. They're all round it, and nobody's in it." | Börjar förstå. |
| `rs-m07-stop` | efter andra punkten | ECHO | "Please don't go looking for this. I'm asking you. I've never asked you for anything." | Hör själv hur det låter. |
| `rs-m07-contact` | kontakt | MARA | "Move! Right now!" | Fara. |
| `rs-m07-late` | tiden ute | MARA | "That's enough for one day. Come in, before they close the street." | |
| `rs-m07-caught` | tagen | MARA | "No. … Not another one." | |

**Slutscen** – kartan på väggen. *Bilden visar sju ritade linjer. Spelet lägger på den åttonde.*
- **MARA** `rs-m07-lines`: "Seven people. Seven routes. I drew mine from memory." *(Pekar.)*
- **MARA** `rs-m07-away`: "They all start near the same place. And they all go away from it." *(Långsamt.)*
- [On screen: seven lines. Then an eighth is drawn, slowly.]
- **MARA** `rs-m07-eighth`: "This one's new." *(Tittar på dig.)*
- [Silence, 3 s. **The eighth line is the route you walked in THE LONG WAY HOME.**]
- **MARA** `rs-m07-clearing`: "He's been clearing the streets around something. And we've been doing the clearing."
- **MARA** `rs-m07-school`: "It's a school." *(Förstår inte än.)*

*Saknas rutten (annan telefon, raderad) ritas en neutral åttonde linje. Texten fungerar ändå. Rutten visas utan karta och gatunamn och lämnar aldrig telefonen.*

**Debriefing**
> Mara thinks it is where he is hiding. She would like to see his face.

## 08 THE SCHOOL
*You can't go there* · en plats, smyg genom tät samling · cirka 25 min · intensitet 9

**Briefing**
> The streets around the school were empty for days. They are not any more. What was led away is finding its way back.
>
> Two people make twice the noise. Mara will watch from across the street. You go in.

**Objective:** Get through to the school without drawing the infected after you.

| Id | När | Vem | Replik | Regi |
|---|---|---|---|---|
| `rs-m08-start` | start | MARA | "If he's in there, don't do anything stupid. Just tell me he's real." | |
| `rs-m08-around` | 15 % av vägen | ECHO | "You need to turn around." | Rösten håller inte. |
| `rs-m08-lead` | 35 % av vägen | ECHO | "They follow you. You know they follow you. If you go there, they'll go there. Please." | Inte ett hot. En far. |
| `rs-m08-wide` | 55 % av vägen | ECHO | "All right. All right. Then go wide. There's a big group by the wall, don't go near them. Quietly. Please, quietly." | Ger upp och börjar hjälpa. Den bästa vägledning han någonsin har gett dig. |
| `rs-m08-near` | 200 m kvar | MARA | "I can see the building. There's something in the window. … Is that a drawing?" | |
| `rs-m08-contact` | kontakt | ECHO | "Away from the school! Take them away from the school!" | Det är inte dig han är rädd om. |
| `rs-m08-late` | tiden ute | MARA | "There's too many. Pull back. We'll find another way in." | |
| `rs-m08-caught` | tagen | ECHO | "Get up. Please. Please get up." | Han sänker inte volymen. |

**Slutscen**
- [A corridor. Footsteps. Paper under your shoes.]
- [Children's drawings. Empty tins in a neat row. A small sleeping bag.]
- **LUCY** *(ren röst, genom en dörr)* `rs-m08-dad`: "Dad?"
- **LUCY** `rs-m08-outside`: "Dad, there's someone outside. Is it you?" *(Talar i en radio. Som din.)*
- [Silence, 3 s]
- **ECHO** `rs-m08-no`: "No, trouble. It's not me. … It's a friend. Stay behind the door." *(Hans vanliga röst, för första gången. Det är den här han har lånat av.)*
- [A click. He has changed channel.]
- **ECHO** `rs-m08-first`: "I asked the first one. I told him everything, and I asked him to help me. He said no, and he walked away." *(Fort. Det har legat där.)*
- **ECHO** `rs-m08-stopped`: "So I stopped asking."
- **MARA** `rs-m08-how-many`: "How many?" *(Radio. Iskall.)*
- **ECHO** `rs-m08-seven`: "Seven. And then I'd hear them, and… and I'd turn the volume down."
- [Silence, 2.5 s]
- **ECHO** `rs-m08-silent`: "The night I didn't answer, I was trying to find somebody else. I didn't want it to be you." *(Till dig.)*
- **ECHO** `rs-m08-eleven`: "She's eleven."
- [Silence, 2 s]
- **ECHO** `rs-m08-would`: "What would you have done?" *(Ingen retorik. Han vill verkligen veta.)*
- [Silence, 4 s. Nobody answers.]

**THE LIE – CHAPTER COMPLETE**
> There is a row of names on the wall beside the small sleeping bag. She has written down everyone who ran for her.
>
> Yours is the last. It says: *the fast one.*

---

# CHAPTER 3 – THE PRICE

*Who deserves to be saved?*

**Korttext, synlig först när kapitel 2 är klart:** Now you know why. Four missions, and one of them is the last.

## 09 ONE MORE RUN
*This time you know* · samla förföljare, led bort dem · cirka 25 min · intensitet 8

**Briefing**
> The infected have followed you to the school. By tonight they will be at the doors.
>
> There is one way to move them, and you have done it before. Nobody had told you, that time.

**Objective:** Let the infected find you. Then lead them away from the school, and lose them.

*Ny mekanik: FOLLOWING 6/10. Målet på andra sidan visas när tillräckligt många följer. I litet område räcker färre.*

| Id | När | Vem | Replik | Regi |
|---|---|---|---|---|
| `rs-m09-owe` | start | MARA | "You don't owe that man anything. I want somebody to have said that." | |
| `rs-m09-fast` | 30 s | LUCY | "Dad says you're really fast. … Are you faster than them?" | Nyfiken. Det är en riktig fråga. |
| `rs-m09-ask` | 70 s | ECHO | "I'm asking, this time. You can say no. You can switch me off and go." | Det är därför han förlorade den första. |
| `rs-m09-enough` | tillräckligt många följer | ECHO | "That's enough. That's plenty. Don't take any more. Now walk them out of there." | Förut ville han ha fler. |
| `rs-m09-half` | halvvägs | ECHO | "There's two ahead of you, and a clear street to the side of them. I'm telling you everything I can see." | Ny ärlighet, ovan. |
| `rs-m09-contact` | kontakt | ECHO | "Too close. Forget the plan, get away from it!" | Han väljer dig före planen. |
| `rs-m09-late` | tiden ute | MARA | "They've turned back. We'll have to do it again." | |
| `rs-m09-caught` | tagen | ECHO | "No. I asked. This time I asked. …" | |

**Slutscen**
- [Running feet slow to a walk. The groans are far behind.]
- **LUCY** `rs-m09-gone`: "They're going. I can see them going." *(Vid fönstret.)*
- **LUCY** `rs-m09-all-wanted`: "Dad says everybody wanted to help. That's nice of them." *(Menar det.)*
- [Silence, 3 s]
- **MARA** `rs-m09-yes`: "Yes. … It was." *(Det svåraste hon säger i hela kampanjen.)*

**Debriefing**
> You have bought her a day. Perhaps less.
>
> Mara has unfolded the map again. There is a church tower on it, and a bell that runs on electricity.

## 10 THE BELL
*Loud enough for all of them* · ge klockan ström, håll dig undan · cirka 25 min · intensitet 9

**Briefing**
> The safety zone sends one truck along the edge of the district every night. At four it stops for ten minutes.
>
> Somebody has to take Lucy out of the school and walk her there. Somebody else has to ring a bell.
>
> "I'll get her," says Mara. "She never sent anyone anywhere."

**Objective:** Switch on the power to the church bell. Then stay alive while Mara gets Lucy out.

| Id | När | Vem | Replik | Regi |
|---|---|---|---|---|
| `rs-m10-start` | start | ECHO | "The alarms in this district have been dead since the first day. Get that fuse box running and I can ring the bell from here." | |
| `rs-m10-before` | 3 min | MARA | "If this had worked on the first day, would you have used it?" | Till Echo. |
| `rs-m10-before-answer` | direkt efter | ECHO | "Yes. … I'd like to think so." | |
| `rs-m10-ring` | strömmen på | ECHO | "Here it comes. Get away from that tower!" | Klockan börjar. |
| `rs-m10-working` | 30 s senare | ECHO | "It's working. Oh God. It's really working." | Gråter nästan av lättnad. |
| `rs-m10-inside` | 45 % av tiden | MARA | "I'm in the school. Lucy? My name's Mara. Your dad sent me." | Hon väljer att säga det. |
| `rs-m10-bag` | 20 s senare | LUCY | "Can I bring my sleeping bag?" | |
| `rs-m10-stops` | 70 %, klockan tystnar | ECHO | "That's the fuse. It's gone. … They've nothing to follow now. Only you." | Kontrollerad. |
| `rs-m10-out` | 88 % av tiden | MARA | "We're out. We're in the trees. Keep them busy a little longer." | Andfådd. |
| `rs-m10-contact` | kontakt | ECHO | "It's on you! Run!" | Fara. |
| `rs-m10-late` | säkringen startar inte i tid | MARA | "I can't get near the school. Without that bell we're not going anywhere. Again." | |
| `rs-m10-caught` | tagen | MARA | "We've lost them. … No, Lucy. Keep walking." | |

**Slutscen**
- [Leaves. Two people walking, one with shorter steps.]
- **LUCY** `rs-m10-coming`: "Is my dad coming too?"
- [Silence, 2.5 s]
- **MARA** `rs-m10-hand`: "Give me your hand. It's slippery here." *(Svarar inte.)*
- **LUCY** `rs-m10-pancakes`: "He makes terrible pancakes." *(Som en förklaring till varför han behövs.)*
- **ECHO** `rs-m10-heard`: "I heard that." *(Försöker skratta.)*

**Debriefing**
> They are an hour from the truck. The bell brought every infected in the district to the same place.
>
> It lies between them and the road.

## 11 OPEN CHANNEL
*One speaker left* · överlev tills de är förbi · cirka 25 min · intensitet 10

**Briefing**
> Mara and Lucy are lying still at the edge of the trees. The crowd is moving, slowly, towards them.
>
> You are the only one close enough to draw it off.
>
> You have done this before. There were never this many.

**Objective:** Stay alive, and keep the infected away from Mara and Lucy until they have passed.

| Id | När | Vem | Replik | Regi |
|---|---|---|---|---|
| `rs-m11-start` | start | MARA | "We can't move. They're on both sides of the path. Whatever you can do. Please." | Hon har aldrig bett dig om något. |
| `rs-m11-toomany` | 20 % | ECHO | "It's too many. You can't pull this many, nobody could. … I've done the sums. I'm good at those sums." | Avsky mot sig själv. |
| `rs-m11-whisper` | 32 % | LUCY | "Mara? They're really close." | Viskar. |
| `rs-m11-speaker` | 42 % | ECHO | "There's one more speaker. It's on my roof. It's got its own power." | Helt lugn. |
| `rs-m11-firstday` | 10 s senare | MARA | "Since when?" | |
| `rs-m11-since` | direkt efter | ECHO | "Since the first day." | Ingen ursäkt. |
| `rs-m11-strangers` | 55 %, högtalaren på | ECHO | "I've spent a week asking strangers to do something I wouldn't do myself. … Switching on." | Tonen stiger på långt håll. **Horden byter riktning på kartan.** |
| `rs-m11-turning` | 62 % | MARA | "They're turning. All of them. … Lucy, get up. Now. Walk." | |
| `rs-m11-you` | 80 % | ECHO | "You still there? Stay clear of them. They're coming to me now. Let them." | |
| `rs-m11-contact` | kontakt | ECHO | "Not you as well. Get away from it!" | Fara. |
| `rs-m11-late` | – | – | *(uppdraget vinns när tiden är ute)* | |
| `rs-m11-caught` | tagen | MARA | "They've stopped following. They're coming back this way. … Lucy, lie down." | |

**Slutscen**
- [A long, steady tone, far away. Wind.]
- **LUCY** `rs-m11-dad`: "Dad? What's that noise?"
- **ECHO** `rs-m11-trouble`: "Hey, trouble. That's me. Loud, isn't it?" *(Helt vanlig. Det kostar allt.)*
- **LUCY** `rs-m11-are-you`: "Are you coming?"
- [Silence, 2 s]
- **ECHO** `rs-m11-go`: "I need you to go with Mara. Can you do that for me?"
- **LUCY** `rs-m11-promised`: "You promised."
- **ECHO** `rs-m11-know`: "I know I did." *(Lovar inget nytt.)*
- [Silence, 3 s]
- **LUCY** `rs-m11-signature`: "Your pancakes aren't that bad." *(Hon förstår mer än han tror.)*
- [Silence, 4 s. Only the tone.]

**Debriefing:** *(tyst, läses bara om man ber om det)*
> Mara carries the sleeping bag. Lucy walks in front.

## 12 RADIO SILENCE
*The last stretch* · en plats, nästan tomma gator · cirka 20 min · intensitet 5

**Briefing**
> It is a quarter past three. The truck leaves at ten past four.
>
> The streets are almost empty. You can hear why.

**Objective:** Get to the truck.

*Designregel: kampanjens lugnaste uppdrag, med få smittade och ingen musik. Tonen från hans högtalare hörs svagt hela vägen och blir svagare med avståndet. ECHO: ON / OFF finns kvar. Ingen säger något om den.*

| Id | När | Vem | Replik | Regi |
|---|---|---|---|---|
| `rs-m12-start` | start | ECHO | "Morning. … I've got you on camera four. Nobody near you. It's a nice change." | Samma "Morning" som i 02. |
| `rs-m12-name` | 20 % av vägen | ECHO | "It's Daniel, by the way. I never said. Nobody asked, and I was glad about that." | |
| `rs-m12-names` | 40 % av vägen | ECHO | "I've written their names down. The ones I had. It's on the desk, if anyone ever comes here. Tomas is at the top." | Till Mara, fast han säger det till dig. |
| `rs-m12-two` | 55 % av vägen | ECHO | "Two of them, up ahead. Cross over and give them some room. … That's it." | Nattoperatören, en sista gång. |
| `rs-m12-true` | 75 % av vägen | ECHO | "I did like having you there. That part was true." | |
| `rs-m12-near` | 200 m kvar | ECHO | "There's the truck. I can't see any further than this. You're off my last camera." | |
| `rs-m12-contact` | kontakt | ECHO | "Behind you. Go." | Fara, men lugn. |
| `rs-m12-late` | tiden ute | MARA | "It's leaving. I made them promise to stop tomorrow. Stay alive until then." | |
| `rs-m12-caught` | tagen | ECHO | "No. Get up. … You're so close. Get up." | |

**Slutscen**
- [An engine, idling. A tailgate. The tone is very far away.]
- **MARA** `rs-m12-here` *(ren röst)*: "You made it. Get in." *(Till dig.)*
- **ECHO** `rs-m12-safe`: "Is she safe?" *(Svagt.)*
- [Silence, 1.5 s]
- **MARA** `rs-m12-shes-safe`: "She's safe." *(Det är allt han får av henne.)*
- [Silence, 3 s]
- **ECHO** `rs-m12-good`: "Good."
- [Silence, 3 s. The tone stops. Only the hiss of his radio is left.]
- **ECHO** `rs-m12-off`: "You can switch me off now, if you like." *(Till dig.)*
- [Silence, 4 s. Nobody does.]
- **ECHO** `rs-m12-last`: "Don't stop. Don't look back." *(Låg, varm. Samma tempo som alltid. Spela inte in någon tredje mening. Lämna plats för den.)*
- [Silence, 4 s. The hiss. **Here the third sentence should have been.**]
- [The hiss ends.]
- [Silence, 6 s. Nothing at all: no hiss, no tone, no music.]
- [On screen: OUTBREAK / RADIO SILENCE / CAMPAIGN COMPLETE]

**Slutbild:** ett skrivbord med ett headset, en lista med namn skriven för hand (oläslig) och en barnteckning. Stolen är tom. Inget annat.

**RADIO SILENCE – CAMPAIGN COMPLETE** *(tyst, läses bara om man ber om det)*
> Seven people ran for her without knowing it. One ran knowing.
>
> She asks about them sometimes. Mara tells her their names.
>
> Nobody has answered on his channel since.

### Efter eftertexten
*Visas bara för den som har klarat REGENESIS. Annars finns scenen inte, och inget antyder att något saknas.*

- [A receiver switches itself on. A room somewhere beyond the line.]
- **UNKNOWN STATION** `rs-post-asking`: "They're asking when we're coming."
- [Silence, 3 s]
- **SECOND VOICE** `rs-post-answer`: "Don't answer." *(Trött, inte ond.)*

*Motsäger inte REGENESIS 14: stationen har bekräftat datan. Den säger bara inget om vad som händer sedan. Regeln "ingen skurk" gäller: rösten vet något vi inte vet.*

---

## Regler för texten

- **Hemligheten är varför, inte att.** Lucy, skolan och ordet "bait" får inte synas på kort, i briefingar eller i butikstext före 08.
- Siffrorna är fasta: sju före dig, du är den åttonde, tre i huset, Lucy är elva, nitton timmar.
- Echo blir aldrig uttryckligen förlåten. Mara säger "She's safe", inget mer.
- Ingen berättar sanningen för Lucy. Ingen säger till spelaren vad som är rätt.
- Echo hotar aldrig. Han höjer rösten bara när någon är nära att dö.
- Inga svängar och inga höger/vänster: spelet känner inte spelarens väg. Bara mål, avstånd och vad som finns omkring.
- Inga uppmaningar att spela i mörker, blunda eller sluta se sig om i trafiken. Spelets säkerhetsvarningar hörs alltid, även i 05.
- Mål är punkter på det allmänna gångnätet. "Skolan" är aldrig en verklig skola.

## Vad som måste byggas

| Behov | Uppdrag | Finns? |
|---|---|---|
| Mål i ordning, zoner, smyg, hord bakifrån, ljud som lockar, överlev och nå en dörr | alla | Ja |
| Samla förföljare (FOLLOWING 6/10) | 09 | **Nytt** |
| ECHO: ON / OFF | 05–12 | **Nytt** |
| Spara rutten från 03 tills kampanjen är klar och rita den utan karta | 07 | **Nytt.** I dag raderas rutter efter en vecka |
| Uppdrag utan mål på kartan tills en röst visar det | 05 | Liknar 01 FIRST CONTACT, behöver prövas |
| Repliker som triggas av andel av vägen | 08, 12 | Ja |
| Scen som bara visas om en annan kampanj är klar | slutet | **Nytt**, litet |
| Bruset som vrids ner när man blir tagen | 01–03 | **Nytt ljud** |
| Ton som blir svagare med avståndet | 12 | **Nytt ljud** |

Kan FOLLOWING inte byggas bra går 09 att göra som en hord bakifrån (som REGENESIS 08). Kampanjen överlever det, men förlorar sin bästa spegling av 03.

## Omfång

- 12 uppdrag i 3 kapitel, tillsammans ungefär 4,5–5 timmar till fots.
- 171 repliker varav 169 nya tagningar (två är samma tagning som en tidigare replik) och cirka 9 100 tecken. Därtill berättarens 12 briefingar och 12 debriefingar.
- Två inspelningar återanvänds från REGENESIS.
- Nya röster: Echo, Mara, Lucy, Tomas och SECOND VOICE. **Lucy och Echo ska provas med tre repliker var innan något annat spelas in.** Prova `rs-m09-fast`, `rs-m11-promised`, `rs-m11-signature` och `rs-m02-hunt`, `rs-m08-first`, `rs-m12-last`.
- 12 uppdragsbilder, 3 kapitelomslag, 1 kampanjbild och 1 slutbild.

## Öppet att ta ställning till

1. **Echos namn.** Han heter Daniel i 12. Det gör honom till en människa precis innan han försvinner. Alternativet är att han aldrig säger det.
2. **Scenen efter eftertexten** binder en kampanj 3 som inte är skriven. Den kan strykas utan att något annat ändras.
3. **Namnet på knappen.** ECHO: ON / OFF är tydligt. RADIO: ON / OFF låter bättre men är fel, eftersom Mara hörs ändå.
