# Deck Pet

A pixel cat named Simba who lives on nine keys of your **fifine AmpliGame D6**. Feed him, wash him, play a fishing game with him, and level him up over a year.

![Simba's buttons, his speech bubble, the stats screen, the fish game, roam mode and catnip](docs/preview.png)

## Compatibility

| Device | Status |
|---|---|
| fifine AmpliGame D6 on Windows, with fifine Control Deck 3.10.201 | Made for this deck and tested on it |
| Elgato Stream Deck | **Not tested** |
| Other decks | Not tested |

## Install

1. **[Download Deck Pet](https://github.com/soalverse/deck-pet/releases/latest/download/deck-pet.zip)**, then right-click the ZIP and choose **Extract All**.
2. Press `Win + R`, paste `%APPDATA%\HotSpot\StreamDock\plugins` and press Enter.
3. Copy the `com.soalverse.deckpet.sdPlugin` folder into the folder that opens.
4. Fully quit fifine Control Deck from its icon near the clock, then open it again.
5. Drag **Deck Pet** onto a 3x3 block of keys. Each key works out its own job from where it sits.

**Updating:** quit Control Deck, copy the new folder over the old one, and open it again. Simba keeps his level.

Your existing layout stays as it is. Short on space? Put Deck Pet on a single key for a mini Simba. Each press gives him whatever he needs most.

## The keys

| | | |
|---|---|---|
| **Feed**: a full meal | **Treat**: a little food and fun, a little messy | **Catnip**: zoomies, then a 5 minute rest |
| **Wash**: squeaky clean | **Simba**: press him to pet him | **Game**: Fish Catch |
| **Nap**: sleep or wake up | **Stats**: roam mode, press again for the stats screen | **Talk**: he asks for what he wants, and that key flashes gold |

He eats ten times in a row before he refuses. A two minute break, or doing something else with him, resets that.

## What the stat bars mean

The Stats key shows four bars, from top to bottom:

| Bar | Need | Goes up with | Goes down |
|---|---|---|---|
| 🟥 Red | **Food**: how full he is | Feed, Treat | Over time, and a little when he plays |
| 🟨 Yellow | **Fun**: how entertained he is | Petting, Game, Treat, Catnip | Over time |
| 🟩 Green | **Energy**: how rested he is | Nap | While he's awake, and when he plays or has catnip |
| 🟦 Blue | **Clean**: how clean he is | Wash | Over time, and a little with each treat |

Under them is his level, with a thin gold bar for progress to the next one. A gold star means he has earned all of today's XP.

For the same bars with names, press **Stats** twice. That screen also shows today's XP, his next unlock and your best fish score.

Simba can get hungry and grumpy, but he never dies or loses a level.

## Levels

Looking after him earns up to 30 XP a day, so level 10 takes a full year of daily care.

| Level | Unlocks | With full care every day |
|---|---|---|
| 2 | Sparkles | about 8 days |
| 4 | A butterfly | about 7 weeks |
| 6 | Glowing paw prints in roam mode | about 4 months |
| 8 | A golden glow | about 7½ months |
| 10 | A kitten companion | 1 year |

His progress saves by itself and survives a restart. A backup copy covers a damaged save.

## Moving to another computer

1. On the old computer, open Control Deck and click any Deck Pet key. In the options below the keys, click **Export pet**. A file like `simba-level-3.deckpet` appears on your Desktop.
2. Take that file to the new computer and [install Deck Pet](#install) there.
3. Click any Deck Pet key in Control Deck, click **Import pet** and choose the file.

You'll see who's coming in before anything is replaced, and a copy of the pet that was there is kept. An export is also a good backup.

## Fish Catch

The top six keys are the screen and the bottom row is **Left**, **Quit** and **Right**. Catch the fish and dodge the water. You have three lives, and it keeps getting faster.

## Build it yourself

Needs Node.js 20 or newer.

```
npm install
npm test
npm run build
```

## License

[MIT](LICENSE). The built plugin includes [ws](https://github.com/websockets/ws), also MIT.
