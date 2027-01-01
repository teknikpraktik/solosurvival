# GROUND ZERO – manus, utkast 1

> **ERSATT 2027-01-01.** Utkastet byggdes aldrig och innehåller Shepherd, som är borttagen. Gällande manus: [`../REGENESIS-COMPLETE-SCRIPT.md`](../REGENESIS-COMPLETE-SCRIPT.md).

Kapitel 2 i REGENESIS. Dag 2–4, fem uppdrag till fots. Inget är inspelat eller byggt. Ändra fritt; först när texten är godkänd blir
replik-id:n permanenta.

**Dramatisk fråga:** Vad hände med evakueringsstyrkan, och varför tystnade den?

**Kapitlets linje:** Watchtower skickade människor till en byggnad som planen kallade säker. För varje uppdrag kommer skulden närmare
henne: först planen, sedan företaget, till sist hennes eget nät.

| # | Uppdrag | Det spelaren gör | Det spelaren får veta | Nytt i spelet |
|---|---|---|---|---|
| 01 | BACK INSIDE | Går till the Waystation, får ett nytt mål där | Shepherd försökte varna | Målet flyttas |
| 02 | THE RESEARCH LOGS | Följer Shepherds stopp, hör deras loggar | REGENESIS, säkerhetsstoppet, namnet Voss | – |
| 03 | THE PURSUIT | Bär ett papper till the Bunker med en hord bakom sig | NEXAGEN visste två dygn före | Horden |
| 04 | THE BLOCKADE | Tvingas byta väg, håller en zon | Varningen låg i Watchtowers eget nät | – |
| 05 | PATIENT ZERO | Söker längs stängslet, flyr när larmet går | Hur smittan kom ut; några lever | Målet flyttas + horden |

**Så läser du:** *Intro*, *mål* och *efter vinst* läses av berättaren. Resten är radio under matchen. `[…]` är när repliken sägs.
Radion säger aldrig hur många stopp det är, eftersom glesa vägnät ibland ger två i stället för tre.

---

## 01 BACK INSIDE
*The last place they were seen* · cirka 20 min

**Intro**
> The helicopter set you down among strangers. By morning, most of them had moved on.
> Watchtower has played one broken call all night. The evacuation force. Call sign: Shepherd.
> They set out from the Waystation. It is the last place she knows they were.
> She is not giving you an order. She is asking.

**Mål**
> Go back to the Waystation and find out where Shepherd went.

**Radio**
- `gz-m01-start` [start] WATCHTOWER: "Runner Seven, Watchtower. I have no right to send you back out there. But Shepherd left the Waystation on my word. I need to know what I sent them into."
- `gz-m01-quiet` [efter 75 s] WATCHTOWER: "It is quieter than it was. That does not mean empty. Watch your map."
- `gz-m01-hunt` [första gången du upptäcks] WATCHTOWER: "One of them has your trail. You know how this works. Distance first, then direction."
- `gz-m01-half` [halvvägs till the Waystation] WATCHTOWER: "The Waystation stopped answering last night. There were people in there, Runner."
- `gz-m01-gate` [framme] WATCHTOWER: "You are at the gate. No one is answering. … Wait. Shepherd left a radio here, and it kept recording. Keep moving while I play it."
- `gz-m01-shepherd` [direkt efter] SHEPHERD: "Shepherd to Watchtower. We are at the NEXAGEN perimeter. The reception building is not safe. Do not send the buses. Do not send anyone. … Watchtower, do you copy?"
- `gz-m01-plan` [35 s efter framkomst, nytt mål på kartan] WATCHTOWER: "I did not copy. … That building was on the plan. A safe assembly point. I never questioned it. Their first stop is on your map. Go there."
- `gz-m01-near` [200 m kvar till det nya målet] WATCHTOWER: "Close now. Look for where a convoy would pull over."
- `gz-m01-contact` [zombie på dig] WATCHTOWER: "Too close, Runner! Get away from it!"
- `gz-m01-win` [vinst] WATCHTOWER: "That is Shepherd's marker. They left a voice log at their stops, and there are more stops. … Rest. Tomorrow we follow them."
- `gz-m01-late` [tiden ute] WATCHTOWER: "The signal from that radio is gone. We are too late today. Pull back. We try again."
- `gz-m01-caught` [fångad] WATCHTOWER: "Runner Seven, respond. … Not you too."

**Efter vinst**
> The bags along the Waystation walls were gone. They had waited as long as they could, and then they had walked.
> On Shepherd's marker, under the arrow, someone has written: fourteen sick. They had set out with none.

*Spelmässigt:* två sträckor på vardera cirka 900 m. Få infekterade, flest längs den andra sträckan.

---

## 02 THE RESEARCH LOGS
*Follow the ones who went before* · cirka 20 min

**Intro**
> An evacuation force marks its road, so that others can follow.
> No one did.
> At each stop they left a recording. Watchtower wants to hear them in order, whatever is on them.

**Mål**
> Follow Shepherd's route, stop by stop, and recover their logs.

**Radio**
- `gz-m02-start` [start] WATCHTOWER: "Shepherd's stops are on your map. Take them in order. When you reach one, I can pull the log from there."
- `gz-m02-way` [efter 90 s] WATCHTOWER: "They drove this road with lights on, so people would see them. You should do the opposite."
- `gz-m02-log1` [första stoppet] SHEPHERD: "Shepherd log. We have met people on foot, coming from NEXAGEN. Some are sick. They all wear wristbands with the same word on them. Regenesis."
- `gz-m02-after1` [direkt efter] WATCHTOWER: "Regenesis. That is not in any plan I have. Keep going, Runner."
- `gz-m02-log2` [mellanstopp, om det finns] SHEPHERD: "Shepherd log. It is not only the patients. The staff are sick too. They go quiet first. Then they turn on whoever is closest."
- `gz-m02-half` [70 % av tiden] WATCHTOWER: "Time is short. There is more on this road than I hoped, and less of it is human."
- `gz-m02-contact` [zombie på dig] WATCHTOWER: "Runner, behind you! Move!"
- `gz-m02-log3` [sista stoppet] SHEPHERD: "Shepherd log. A nurse gave us a company memo. They stopped Regenesis for safety. Then the stop was lifted. Signed, E. Voss. We are leaving the page here."
- `gz-m02-win` [direkt efter] WATCHTOWER: "E. Voss. … Someone knew enough to stop it, and someone signed to start it again. Bring me that page, Runner."
- `gz-m02-late` [tiden ute] WATCHTOWER: "You have been out there too long. Leave the rest. We try again."
- `gz-m02-caught` [fångad] WATCHTOWER: "Runner Seven, respond. … Runner, that was their road too."

**Efter vinst**
> One sheet of paper, folded twice. The rain has taken most of the date.
> There is an old machine that could still read it. It stands underground, among people who have not seen daylight in three days.

*Spelmässigt:* kapitlets lugnaste uppdrag, samma bana som THE SUPPLY RUN men i fast ordning. Spelaren ska misstänka Voss här.
Uppdrag 04 vänder på det.

---

## 03 THE PURSUIT
*Something is walking in your footsteps* · cirka 20 min

**Intro**
> The Bunker was built for another war. Now it is full of people waiting for this one to pass.
> A node in the old emergency network still runs down there. It can read the page, and send it to Watchtower.
> But you have left a trail across these streets, and something has begun to follow it.

**Mål**
> Carry the memo to the Bunker. A horde is following the path you walk. It is slower than you, but it does not stop.

**Radio**
- `gz-m03-start` [start] WATCHTOWER: "The Bunker is on your map. They know you are coming. Go steady, Runner. This is not a sprint."
- `gz-m03-horde` [horden bildas] WATCHTOWER: "Behind you. Not one, not five. A whole group, moving together along the way you came. Do not go back that way."
- `gz-m03-slow` [45 s senare] WATCHTOWER: "It is slower than you. You have time to cross the roads safely. You do not have time to stand still."
- `gz-m03-near` [horden nära] WATCHTOWER: "The horde is closing. Pick up the pace."
- `gz-m03-gained` [avståndet växer igen] WATCHTOWER: "Good. You are pulling away. Keep it like that."
- `gz-m03-half` [halvvägs] WATCHTOWER: "Halfway. It is still growing. Every street you pass, more of them join."
- `gz-m03-contact` [zombie på dig] WATCHTOWER: "They are on you! Go, go!"
- `gz-m03-door` [200 m kvar] WATCHTOWER: "Two hundred metres. They will open once, for you, and close again."
- `gz-m03-in` [vinst] WATCHTOWER: "Door is shut. You are in. Give the page to the node. … Reading it now."
- `gz-m03-win` [direkt efter] WATCHTOWER: "The safety stop is dated two days before our first call. Two days, Runner. They knew."
- `gz-m03-late` [tiden ute] WATCHTOWER: "They cannot hold the door any longer. Lose the horde and find cover. We try again."
- `gz-m03-caught` [fångad] WATCHTOWER: "Runner Seven, respond. … Keep that door closed. Keep it closed."

**Efter vinst**
> They make room for you on a bench and do not ask where you have been.
> Above the ceiling, the horde walks past. It takes a long time.

*Spelmässigt:* horden går i spelarens verkliga spår, långsammare än rask gång. Den bildas bakom spelaren, aldrig närmare än 300 m.

---

## 04 THE BLOCKADE
*A message no one answered* · cirka 20 min

**Intro**
> The lights in the Bunker dip, come back, and dip again.
> When they go out, the people here lose their air, and Watchtower loses the old network.
> There are switching points above ground that can feed the shelter from another line. Someone has to go up.

**Mål**
> Reach the switching point and stay inside its zone until the power is back.

**Radio**
- `gz-m04-start` [start] WATCHTOWER: "The switching point is on your map. They are down to emergency lights, Runner. I said you would be quick."
- `gz-m04-ahead` [en tredjedel av vägen] WATCHTOWER: "I see movement ahead of you. Slow down and watch the map."
- `gz-m04-blocked` [halvvägs, målet flyttas] WATCHTOWER: "No. They are packed tight around that site. You are not going through that. There is a second point. I am moving your marker."
- `gz-m04-choose` [40 s senare] WATCHTOWER: "There is more than one way to this one. I can see the streets. You can see what is on them. Your choice."
- `gz-m04-contact` [zombie på dig] WATCHTOWER: "Leave it, Runner! Get clear first!"
- `gz-m04-hold` [inne i zonen] WATCHTOWER: "Power is building. Stay in the zone. … The node is waking up. There are old messages in the queue. It is playing them out."
- `gz-m04-voss` [40 % klart] ELENA VOSS: "This is Dr. Elena Voss at NEXAGEN. I am calling outside company channels. Please do not use our reception building as an assembly point. I can't say more on an open line. Please call me back."
- `gz-m04-paused` [du lämnar zonen] WATCHTOWER: "You are outside the zone. It is holding. Come back when you can."
- `gz-m04-resumed` [du är tillbaka] WATCHTOWER: "You are back in. Hold."
- `gz-m04-lights` [vinst] WATCHTOWER: "They have light. They have air. … Runner, that message came in the day before it started."
- `gz-m04-win` [direkt efter] WATCHTOWER: "It was not lost at NEXAGEN. It was in our network. In my queue. … Nobody called her back."
- `gz-m04-late` [tiden ute] WATCHTOWER: "The Bunker has gone dark. They are breathing what they have left. Come back, Runner. We try again."
- `gz-m04-caught` [fångad] WATCHTOWER: "Runner Seven, respond. … Please respond."

**Efter vinst**
> The channel stays silent for most of the night.
> When Watchtower speaks again, she does not mention the message. She gives you Shepherd's last position. It is at the building.

*Spelmässigt:* två sträckor, den första avbryts. Zonen fungerar som i THE LAST SIGNAL, 45/60/60 s, så att Elenas meddelande alltid hinner
spelas klart. Det finns alltid minst en fri väg till den andra punkten, annars flyttas målet till en punkt som har det.

---

## 05 PATIENT ZERO
*Where it began* · cirka 30 min

**Intro**
> Every map Watchtower has still calls it a safe assembly point.
> The reception building stands dark behind its fence. No one is asking you to go inside.
> What Shepherd left behind is out here, along the edge.
> If any of them are alive, this is where the trail begins.

**Mål**
> Search Shepherd's last stops along the perimeter. Be ready to leave fast.

**Radio**
- `gz-m05-start` [start] WATCHTOWER: "I am not going to tell you it is safe. I have said that about this place before. Their last stops are on your map."
- `gz-m05-quiet` [efter 90 s] WATCHTOWER: "The Bunker can read what you find now, and so can I. Anything with a name or a date."
- `gz-m05-first` [första stoppet] WATCHTOWER: "An exposure report. The first case was not a patient. He worked there. He felt ill, and he went home to the city. … That is how it got out."
- `gz-m05-middle` [mellanstopp, om det finns] WATCHTOWER: "More names, all staff. When they got sick they went to the reception building, because that is where the doctors were. And I sent Shepherd to the same door."
- `gz-m05-contact` [zombie på dig] WATCHTOWER: "Break away! Do not let them pin you against that fence!"
- `gz-m05-log` [sista stoppet] SHEPHERD: "Shepherd, last log. We got some of them out. One of the researchers showed us the way. We are walking to a place that can treat them. If you hear this, do not stay here."
- `gz-m05-alarm` [25 s senare, larm hörs, målet flyttas] WATCHTOWER: "That alarm is the building. Everything in the district can hear it. Get out, Runner! New point on your map!"
- `gz-m05-horde` [horden bildas] WATCHTOWER: "They are coming to the sound from every side, and you are in front of it. Do not turn around."
- `gz-m05-near` [horden nära] WATCHTOWER: "They are right behind you. Keep moving!"
- `gz-m05-out` [200 m kvar] WATCHTOWER: "Two hundred metres and you are out of it. Do not stop now."
- `gz-m05-clear` [vinst] WATCHTOWER: "You are clear. … They got out, Runner. Some of them got out."
- `gz-m05-win` [direkt efter] WATCHTOWER: "Wait. I have a beacon. Weak, far off, the same code again and again. That is not Shepherd's code. … But someone is still out there."
- `gz-m05-late` [tiden ute] WATCHTOWER: "There are too many of them now. Leave it and get away from there. We try again."
- `gz-m05-caught` [fångad] WATCHTOWER: "Runner Seven, respond. … I did it again."

**Efter vinst**
> The alarm dies. Behind you the building is only a shape again.
> You never saw the inside of it.

**Epilog: GROUND ZERO – CHAPTER COMPLETED**
> NEXAGEN knew for two days. One person tried to say so, and was left waiting in a queue.
> Shepherd is still missing. But now there is a direction.
> Before dawn, Watchtower calls the number Elena Voss left. It rings for a long time.
> Somewhere beyond the city, someone keeps sending the same short code. They have not given up.

*Spelmässigt:* stopp längs en båge, sedan flykt cirka 1,2 km med horden efter. Alla platser är vanliga gator runt spelaren. Ingen verklig
byggnad pekas ut.

---

# För produktionen

## Det som måste byggas
1. **Mål som flyttas under matchen.** Ett uppdrag får flera sträckor i följd. Används i 01, 04 och 05. Radion behöver nya ögonblick: "framme
   vid sträcka n, efter x sekunder".
2. **Horden.** En grupp som följer spelarens spår i jämn fart. Ögonblick: bildas, nära, tappar. Används i 03 och 05.
3. **En liten sak:** en replik mitt i en signalöverföring (Elena, 40 %).

Blockaden i 04 är ingen egen mekanik: målet flyttas, och de infekterade samlas vid det gamla målet.

## Röster
- **WATCHTOWER:** samma röst som i THE FALL.
- **SHEPHERD:** ny anonym operatör. Fem inspelningar, storybibelns tak (en i 01, tre i 02, en i 05).
- **ELENA VOSS:** ny röst, ett meddelande. Hon kommer tillbaka i kapitel 3–5, så valet är viktigt.
- **RAVEN TWO:** är inte med.

## Ljud och bild
- Ljud: bandbrus runt loggarna, avlägset byggnadslarm, en hord som går, strömmen som kommer tillbaka.
- Bilder: omslag och fem uppdragsbilder, the Waystation övergiven, the Bunker.

## Avsteg från storybibeln
Storybibeln uppdateras när manuset är godkänt.
- **02:** Shepherds egna loggar berättar i stället för upplästa dokument.
- **Evidence Log** skjuts upp. Fynden ligger i radion och i berättarens texter, så inget går förlorat om den aldrig byggs.
- **04:** en kopplingspunkt för strömmen i stället för en reläpunkt. Uppdraget har dessutom fått signalzonen från THE LAST SIGNAL.
- **05:** ett larm är orsaken till horden. Det förbereder kapitel 3, som handlar om ljud.
- **Epilogen:** Watchtower ringer upp Elena. Nytt, och svaret på "Nobody called her back".
