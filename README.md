# Deck Pet

A free virtual pet plugin for the **fifine D6** (fifine AmpliGame D6). Pixel pets live on your keys: Simba the cat, Cleo the dog, Charlie the bunny and Fred the turtle. Feed them, wash them, play a catching game with them, dance along to Spotify, and level each one up over a year.

<img src="docs/preview.png" width="640" alt="Six panels, one under the other: the four pets, a pet's nine keys, the stats screen, the catching game, roam mode and zoomies">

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
5. In the list of actions, open **Deck Pet** and drag what you like onto your keys. Your existing keys stay as they are.

| Action | What it does |
|---|---|
| **Deck Pet (3x3)** | The full pet, on nine keys. You only drag one: see [Placing the 3x3 pet](#placing-the-3x3-pet). |
| **Deck Pet (1 key)** | A mini pet. Each press gives it whatever it needs most. Click the key in Control Deck to choose who lives there. |
| **Switch Pet** | Optional. Swaps the 3x3 pet for the next one, and shows who that is. |

## Updating

Click any Deck Pet key in Control Deck. The bottom of the options shows your version, and an **Update** button when there's a newer one. Control Deck closes for about 10 seconds and opens again with the new version. Your keys stay where they are and your pets keep their levels. A copy of your pets from just before is saved as `.deckpet-before-update.json` in your user folder.

The new version is checked before anything changes. If it doesn't start, your old one is put back by itself.

**Have a version older than 0.7.0?** It doesn't have the button yet, so update by hand this once: quit Control Deck, copy the new folder over the old one, and open it again.

To look for a new version, the plugin asks GitHub when you open the options. It doesn't send anything about you or your deck.

## Placing the 3x3 pet

**The key you drag is always the middle of the pet.** The other eight go in a ring around it, so the 8 keys touching it, corners included, need to be empty first.

![On the left, one pet key in the middle with eight empty keys around it. On the right, all nine keys filled in](docs/placement.png)

1. Make room: clear a square of 3 by 3 keys.
2. Drag **Deck Pet (3x3)** to the **middle** of that square. On the D6 that's the middle row, on any key except the far left and far right.
3. Click that key in Control Deck. In the options below the keys, choose **Add the other 8 keys**, then **Close and add them**.

Control Deck closes for about 10 seconds and opens again with the whole pet in place. If one of the 8 keys is in use, it tells you and changes nothing. A copy of the page from before is saved as `.deckpet-layout-before.json` in your user folder.

You can also drag **Deck Pet (3x3)** onto all nine keys yourself. Each key works out its own job from where it sits.

## The pets

| Pet | Goes wild for | Says |
|---|---|---|
| **Simba** the cat | Catnip | MEOW |
| **Cleo** the dog | A bone | WOOF |
| **Charlie** the bunny | A carrot | SQUEAK |
| **Fred** the turtle | A strawberry | BLUB |

Every pet has its own level, needs and best score. You can keep just one, swap between them, or put all four on keys of their own and level them together. Pets that aren't on the keys in front of you are paused, so they don't get hungry. A pet that's asleep keeps resting while it's away. If the same pet is on the 3x3 keys and on its own key, it's still one pet with one level.

## Dancing

![Simba, Cleo, Charlie and Fred dancing in purple headphones, with music notes floating up](docs/dancing.gif)

Play something in **Spotify for Windows** and your pets put on headphones and dance, at the speed of the song. They stop when the music does. The big Simba in the picture is level 10, so he has everything unlocked.

- A sleeping pet sleeps through it. Press **Nap** to wake it.
- A sad pet still sways, but keeps its sad face until you look after it.
- Older versions of Spotify don't share the speed of a song, so every song gets the same speed there.
- To switch it off, click any Deck Pet key in Control Deck and untick **Pets dance when Spotify plays**.

There's nothing to sign in to. While a pet is on the keys in front of you, a small background program checks whether Spotify is playing. It uses about 70 MB of memory, and doesn't run when dancing is switched off.

## The 3x3 keys

| | | |
|---|---|---|
| **Feed**: a full meal | **Treat**: a little food and fun, a little messy | **Catnip**, or your pet's own favourite: zoomies, then a 5 minute rest |
| **Wash**: squeaky clean | **Your pet**: press to pet | **Game**: a catching game |
| **Nap**: sleep or wake up | **Stats**: roam mode, press again for the stats screen | **Talk**: your pet asks for what it wants, and that key flashes gold |

A pet eats ten times in a row before it refuses. A two minute break, or doing something else together, resets that.

## What the stat bars mean

The Stats key shows four bars, from top to bottom:

| Bar | Need | Goes up with | Goes down |
|---|---|---|---|
| 🟥 Red | **Food**: how full your pet is | Feed, Treat | Over time, and a little when it plays |
| 🟨 Yellow | **Fun**: how entertained it is | Petting, Game, Treat, its favourite | Over time |
| 🟩 Green | **Energy**: how rested it is | Nap | While it's awake, and when it plays or has its favourite |
| 🟦 Blue | **Clean**: how clean it is | Wash | Over time, and a little with each treat |

Under them is your pet's level, with a thin gold bar for progress to the next one. A gold star means it has earned all of today's XP.

For the same bars with names, press **Stats** twice. That screen also shows today's XP, the next unlock and your best game score.

Pets can get hungry and grumpy, but they never die or lose a level.

## Levels

Looking after a pet earns it up to 30 XP a day, so level 10 takes a full year of daily care. Each pet has its own daily 30.

| Level | Unlocks | With full care every day |
|---|---|---|
| 2 | Sparkles | about 8 days |
| 4 | A butterfly | about 7 weeks |
| 6 | Glowing paw prints in roam mode | about 4 months |
| 8 | A golden glow | about 7½ months |
| 10 | A baby companion: a kitten, puppy, baby bunny or baby turtle | 1 year |

Progress saves by itself and survives a restart. A backup copy covers a damaged save.

## Moving to another computer

1. On the old computer, open Control Deck and click any Deck Pet key. In the options below the keys, choose **All pets** or just one, then click **Export**. A file like `my-deck-pets.deckpet` or `simba-level-3.deckpet` appears on your Desktop.
2. Take that file to the new computer and [install Deck Pet](#install) there.
3. Click any Deck Pet key in Control Deck, click **Import** and choose the file.

You'll see who's coming in before anything is replaced, and a copy of the pets that were there is kept. Pets that aren't in the file stay as they are. An export is also a good backup.

## The catching game

![The game at three stages: slow at the start, faster from 60, and burning snacks on a dark red background from 100](docs/game.gif)

The top six keys are the screen and the bottom row is **Left**, **Quit** and **Right**. Catch the snacks (fish for Simba, bones for Cleo, carrots for Charlie, strawberries for Fred) and dodge the water. You have three lives.

It starts easy and keeps getting harder:

| Score | What happens |
|---|---|
| 0 to 30 | Slow at first, then building up |
| 30 | Missing three snacks in a row costs a life. Small squares under the hearts show how many you've missed, and one catch clears them |
| 60 | A sudden jump in speed |
| 100 | The snacks catch fire, and it gets steeper from here |
| 220 | Top speed |

Letting water go by is never a miss.

## Help and support

If something breaks, or you have an idea, email [help@soalverse.com](mailto:help@soalverse.com) or [open an issue](https://github.com/soalverse/deck-pet/issues).

Deck Pet is free. If you'd like to buy me a coffee, there's a [Ko-fi](https://ko-fi.com/soalverse).

## More D6 plugins

See all my plugins for the fifine AmpliGame D6 in one place: **[fifine-d6-plugins](https://github.com/soalverse/fifine-d6-plugins)**.

## Build it yourself

Needs Node.js 20 or newer.

```
npm install
npm test
npm run build
```

## License

[MIT](LICENSE). The built plugin includes [ws](https://github.com/websockets/ws), also MIT.

This is a fan project, not made or endorsed by Spotify. Spotify is a trademark of Spotify AB.
