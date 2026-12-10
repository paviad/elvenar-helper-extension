# Changelog

## v13.2.0
- **Battle Log: squads by unit.** The Your troops summary now counts the squads you sent of each unit and their share of all your squads, and a new Enemy troops summary does the same for the units you faced. Like the rest of the summary, they follow the filters: one tournament, one spire, or anything else.
- **Battle Log: potions at their real strength.** A potion's boost was taken from the cauldron's list of effects, which can be far below what the drunk potion gives: a Mercenaries' Morale Boost showed +22.8% where the game gave +69.1%. Potions are now valued as the game values them, for fights from now on.
- **Battle Log: tournament points as the game counts them.** A tournament fight's points are now the ones the game adds to your score: the province round's. The points the game also lists for the encounter itself never count, and were added in before, so the total ran high. Each fight's details keep both, with the fellowship's score straight after. Fights recorded before still count both, and the summary says how many.
- **Battle Log: surrendered fights are left out.** The log keeps the fights fought to the end, won or lost: a lost fight is one to learn from. Fights you surrender are no longer recorded, and those already in the log are not shown.
- **Fellowship Adventure: new badges are counted.** A badge the game added after the extension's own list was left out of the summary and the badge stock, as if you had none. Every badge the game knows is now counted.

## v13.1.0
- **Battle Log: saved filters.** Keep a way of looking at your battles under a name, such as "Spire losses": the filters, the columns shown and the sort. Pick it from Saved filters, beside Columns and filters, to see it again on any of your cities. One saved on This tournament or This spire follows the current one from week to week. See Help ▸ Battle Log.
- **Battle Log: quick however long you play.** The page reads the last three months with fights in them; Show all months, above the table, reads the rest. The log itself still keeps every fight.
- **Battle Log: by tournament or spire.** A new Tournament/Spire column says which tournament (Tuesday to Saturday) or spire (Sunday to Friday) each fight was in. Filter it to This tournament, Last tournament, This spire, Last spire or any earlier one, listed newest first. See Help ▸ Battle Log.
- **Battle Log: a world map fight lost or surrendered on the battle screen is no longer taken for a tournament fight.** In a province that is also one of the tournament's, such a fight could still be logged as the tournament's, since it pays nothing to tell them apart. A fight is now the tournament's only when the battle screen says so, as the game itself decides.

## v13.0.2
- **Battle Log: world map fights are no longer taken for tournament fights.** A world map fight in a province that is also one of the tournament's, played on the battle screen, could be logged as a tournament fight. Fights are now told apart by what the game calls the province, and a fight paid without tournament points is a world map fight, including ones already in the log.
- **Battle Log: the HP boost no longer reads a little low.** The game drops the fraction of a hitpoint, so a unit with 128 hitpoints and a +30% boost fights with 166, which measured +29.7%. The HP boost column now shows the listed +30% whenever the fight's hitpoints bear it out, and marks the figure with ⚠ when they do not. Hover over it to see the hitpoints behind it.
- **Tourny: a tournament that starts while the game is open is picked up.** It used to appear only after the game was reloaded.
- **Tourny: the last tournament's provinces are cleared as soon as a new tournament starts.** They used to stay listed until you next opened the world map.

## v13.0.1
- **Battle Log: Spire benefits count as the game counts them.** The Attack boost and HP boost columns added a Spire benefit at its bare value, such as 15%, while the game multiplies it by the level of your Spire's ancient wonder (to 51.8%, say) and leaves it out while that wonder is not built. The columns now match the game's unit window, for fights already in the log too.
- **Battle Log: where a boost comes from.** Hover over an Attack boost or HP boost figure to see, for each of your troop types, every boost that adds to it and its share.

## v13.0.0
- **New Feature: Battle Log.** A new Battle Log page records every fight you fight from now on, in tournaments, on the world map and in the Spire, one row per Spire wave. Each fight keeps your squads and the enemy's, with unit levels, the units each side lost and the units healed after the fight, where it was fought (the tournament province and round, the Spire floor and wave, the world map province and encounter), how (Auto fight, Auto on the battle screen, or played by hand), when, what it paid, and every boost you had running: ancient wonders such as the Sanctuary and Needles of the Tempest, expiring buildings, potions, Spire effects and evolving buildings. Filter and sort the table by any column, see summaries of the filtered fights by kind, round, floor, wave, troop and enemy, with the win rate, both sides' losses and the exchange ratio at the top, and export them as CSV or JSON. Click a fight to see your army against the enemy's, squad by squad, with the units that survived, were healed and were lost. See Help ▸ Battle Log.
- **Fellowship Adventure: the Elvenar Trade Center counts in Magical Manufacturing.** The slider for Golden Bracelets now sets the Trade Center's level, starting at the level in your city, and the enchantment's bonus adds what the Trade Center gives at that level and any other building in the city that raises it, as the game does. It used to be a percentage you had to work out and set yourself.
- **Fellowship Adventure: badge progress stays right after a claim.** A badge claimed since the game was loaded used to be counted twice, once in your stock and once as still in progress.
- **Inventory: a Tome's choices are those of the chapter it was won in.** A Tome won in chapter 24 opened after reaching chapter 25 used to show chapter 25's buildings, which the Tome does not offer.

## v12.1.0
- **Cauldron Optimizer: effect levels.** Along with your diplomas, premium ingredients, selected effects, wonder level and Witch Points, the optimizer now gets each effect's level, as the game listed them when you last opened the cauldron. The optimizer uses them once its own update to take them is live. See Help ▸ Cauldron Optimizer.
- **Move Plan:** a building put back in the inventory with a Teleport ticks off its sell step, just as selling it does.

## v12.0.0
- **New Feature: World Map.** A new World Map page shows every province you have scouted or can scout. A table counts the provinces of each good that are completed, incomplete, being scouted, scoutable or locked, with your boosted goods in bold and the goods of the current and the next tournament marked. Below it, a map draws the provinces as coloured hexes around your city, and a sortable table lists them with scouting cost, time and difficulty. Click a good, a state or a count to filter both. Open the world map in the game once to fill the page in; it then follows your scouting and encounters as you play. See Help ▸ World Map.
- **World Map: Find in game.** Right-click a province on the World Map page, on the map or in the table, and choose Find in game: the province is outlined on the game's own world map, with an arrow at the edge of the screen while it is out of view. If the world map is already open in the game and nothing shows, leave it and open it again.
- **World Map:** an arrow button beside the summary jumps down to the map or the table, and one beside those jumps back up.
- **Helper:** a bell with a count appears in the title bar when there is something to tell you. Its first use: incomplete provinces that still need to be listed for the World Map page. Click the bell to read the notice, and the notice to open that page.
- **City Planner: a size search skips streets.** Searching for 1x1 (or 1x, x1) found every street and settlement trail tile, burying the 1x1 buildings. Streets are still found by name.
- **Move Plan: settlement trails are read as streets.** A city with a settlement's trails, such as the Prey Trail, got a pair of steps for every trail tile, saying to clear the tile and place the trail from the inventory. Send the plan again to get the right steps.
- **Swaps: a full thread leaves the list once you start its replacement.** A new thread started without posting the notice first left the old one listed for good. Any newer thread of yours with the same title now takes it off the list.

## v11.0.0
- **New Feature: Move Plan.** Arrange your city in the City Planner, then choose City ▸ Send Move Plan to Game. The helper's new Plan tab (Alt+C, L) lists the moves that turn your city into that layout, each with a map of where: drags that swap buildings in one go, upgrades, and buildings to place from the inventory. Streets are left to you, except where tiles are in a building's way: a line before that building's move says which tiles to vacate, by selling them or moving them anywhere. The open line is outlined on the game's map as well, with an arrow when it is off screen. Each line ticks itself off as you make the move in the game. If you do something the plan did not ask for, the steps left are worked out again. Every move is still yours to make.
- **Inventory: everything in your Tomes is listed**, not just the buildings: artifacts, goods, resources and Rune Shards too. Choices that grow with your chapter show what they give now, such as 800,000 mana from a Tome of the Plentiful in chapter 25, and Rune Shards are named for their wonder. Royal Restoration from a Tome counts in the RR column, and artifacts show their spell fragments. The new Tome Contents switch hides them all.
- **Sales and street changes show up straight away.** Selling a building or street tiles, laying streets, or moving a street tile now reaches the City Planner and the helper as you do it. Until the game was reloaded, they used to show a sold building as still standing, leave new streets out and keep a moved street tile where it was.
- **City Planner: the culture bonus bar works for planned and visited cities too.** Edit ▸ Edit Culture Modifications sets what share of the culture buildings is helped and what share of those is enchanted, and the bonus changes as you move the sliders. A city saved from your account starts where your account stands.
- **City Planner: building pictures.** Add Building shows each building's picture from the game's build menu, and Configure Building shows a larger one for the chosen level or chapter.
- **City Planner:** a welcome page explains how to get started before the game has sent a city.
- **Cauldron Optimizer:** the optimizer's Fill from the game button fills it with the cauldron you opened last. ElvenAssist now fills the world that is open on the site instead of switching to a world of its own, and each panel's ElvenAssist switch on the site keeps that panel as it is.
- **Cauldron Optimizer on Firefox:** the optimizer is filled in. Firefox had left the site's permission off, so nothing reached it. If it still stays empty, Help ▸ Cauldron Optimizer says where to switch the permission on.
- **Messages:** a search that starts with "to:" looks only at the recipients.
- **Helper:** the tabs wrap onto more rows instead of running past the panel's edge, and take less room.
- **Helper:** tooltips can be seen. They used to open behind the panel. Tooltips anywhere no longer cover nearby buttons or take their clicks.

## v10.8.0
- **The Cauldron Optimizer is filled in from the game.** Keep the [Cauldron Optimizer](https://cauldron-optimizer.vercel.app/home) open in another tab and log in there, then open the Cauldron in the Magic Academy: ElvenAssist sends it your diploma count, this week's premium ingredients, the effects you left switched on in the cauldron's Upgrade Effects screen, the level of the wonder that makes ingredients cheaper, and your Witch Points. Switching an effect on or off in the game updates the optimizer straight away. Each of your cities gets a world of its own there, named after your player and server (such as EA-Balrogville-en3), so your own worlds are never changed. The game only says which ingredients are premium when you log in while the cauldron is ready to brew, so during the cooldown they are left out. See Help ▸ Cauldron Optimizer.
- **City Planner: the culture bonus level is shown in the resource summary.** A bar under the culture row is notched at each culture bonus level and filled to where the city stands. Hover it for the bonus you get and the culture each level needs.

## v10.7.0
- **Swaps: help replacing a full thread.** A swap thread that reaches 100 posts (you can change the number in the Swaps settings) is listed at the top of Swaps, with buttons to copy the notice and the title for the new thread. Post the notice and start the new thread with the same title, and the player you owe in the old thread stays on the list. The extension recognises the replacement from the new thread, so the notice can say anything, and it sees the new thread as soon as you start it.
- **Swaps:** A payment made just before you posted in the next thread no longer counts toward that thread's player. Paying one player and then posting straight away is the usual rhythm of a round, and when both threads had the same player, the earlier payment filled part of the new debt.
- **The helper window keeps up with the game.** Its tabs refresh after every update the game sends, including several in quick succession, instead of sometimes showing an older picture.
- **The City Planner no longer overwrites your game data.** Saving or autosaving a city could write back an older copy of your account, losing messages, trades and knowledge points recorded since the planner was opened. It now saves only the city you are editing.
- **City Planner:** an imported city gets a squad size estimated from its chapter, instead of the chapter number.
- **Tourny Prep:** the tournament countdown no longer overstates the time left when the game has been open a while.
- A browser storage error no longer deletes an account.
- Updates the game sends after the browser has been idle for a while are no longer missed.
- **City Planner:** Ctrl+Z and Ctrl+Y after deleting a building or selling streets no longer leave a blank page. Sell Streets can now be undone.
- **City Planner:** Export works in every game language. It used to do nothing for players whose game is in Polish, Russian, Greek and other languages with letters beyond Western European ones.
- **City Planner:** Import says what is wrong with a string it cannot use. A broken string can no longer be saved and stop the planner from opening.
- **City Planner:** an imported city keeps its chapter. Older exports get the chapter of their most advanced building, not 0.
- **City Planner:** a building whose level is changed from the menu is fully at its new level, so the +/- keys and Export now see it.
- **City Planner:** a building set down quickly after moving it no longer slips a tile.
- **Chat:** older messages keep their authors' names after the chat reloads.
- **Tourny Counters:** squad sizes are rounded up, as the game does.
- **Reset Everything** also forgets the account picked in the open tab.
- The "multiple accounts" notice no longer appears after visiting another city or saving a layout.
- **Less work while you play.** The helper no longer re-saves or re-reads your data after game actions that change nothing, or while its window is collapsed. The City Planner saves once you pause instead of after every change.

## v10.6.0
- **Swaps: the KP instants you hold are listed at the top.** One line shows how many of each size you have and what they add up to, so you can see what you have to repay with without opening the inventory. It follows the game as you use or receive instants.
- **Swaps: see how much you have repaid each player.** Each player's card has a progress bar that fills as you give to their wonders — with knowledge points, rune shards or items — and a breakdown by wonder underneath. The card is marked done once you have given the full amount. Only what you give after posting in their thread counts.

## v10.5.1
- **Fellowship Adventure: the production timeline keeps up without a page refresh.** The fix in 10.3.0 recorded when a production was started, but the timeline went on measuring every production from when the city loaded, so one started later showed up hours early, often already past due. It is now placed at its real finish time as soon as you start it, and the tab no longer waits on a refresh to pick up the change. Productions finishing within a minute of each other share one marker, placed at the last of them.
- **City ▸ Export carries the chapter 25 Experience, Growth and Maturity.** The Throne exams spend Experience and the settlement upgrades spend Growth and Maturity, so the [Chapter 25 planner](https://paviad.github.io/elvenar-ch25-planner/) needs all three to work out what a city can afford. The export now holds the Experience of kids, adults and elders alongside Growth and Maturity, next to the Wisdoms already there.

## v10.5.0
- **Inventory: the buildings inside your Tomes are listed.** A Tome was one row that said nothing of what it held, so weighing one up meant opening it in the game and reading the choices off its window. Each tome building is now a row of its own, typed "Building (Tome)" and naming the Tome under its name, with the size, output, resale value and disenchant value it would have at the chapter the Tome was won in - the chapter the game fills in when the Tome is opened. Search finds them by the Tome's name, and "Aggregate by Name" keeps them apart from buildings already in hand, so a total never counts buildings not yet chosen. There is no Place button on these rows, there being nothing to place until the Tome is opened.
- **Upgrade Finder: tome buildings are suggested too.** They are compared like anything else in the inventory - an evolving one at the stage your artifacts can reach - and the row names the Tome under the replacement, so you know which one to open. Replace hands you the building to place as usual. Grouping by replacement keeps each tome building to itself, and the search box finds them by the Tome's name.

## v10.4.0
- **City Planner: dropping a building on another one takes that one up in its stead.** A drop that landed on an occupied spot used to bounce straight back, so making room meant dragging one building out to a clear patch, moving the second, then fetching the first. Now the building you dropped stays exactly where you put it and the one that was underneath comes up on the cursor, ready to be carried off somewhere else - the drag continues rather than ending. Any drop that covers a single building does this, whatever the two of them measure; only one covering two or more still snaps back, there being no one building to take up. Where the second building goes is yours to decide: put it down without moving and it drops into the space you came from if that space can hold it, and the Move Log records the pair as one entry either way, so Ctrl+Z puts both back.
- **City Planner: a drop that cannot be made now does nothing at all.** Putting a building down where it did not fit either threw it away - that was the fate of one just built, one duplicated, or one a swap had taken up - or dragged it back to where the move began, undoing the work of getting it across the city. Both are a lot to ask of a misplaced click. Such a drop is now simply refused: the building stays on the cursor, exactly where you had it, and you can carry on looking for a spot. Delete is still there for one you have decided against.
- **City Planner: Delete pulls down the building under the mouse.** It reached only the building you were carrying, which meant picking one up to be rid of it. Hovering is enough now, alongside the +/- keys already there, and the Move Log takes it, so Ctrl+Z brings it back.
- **City Planner: a size typed into the search box is found in every view.** The table has long taken a footprint as a search - `7x3` for that exact size, `7x` for anything seven wide, `x3` for anything three long - but the top-down and isometric views put the same box through a search of their own that knew only text, so a size typed there lit up nothing. All three views now go through the one search, so whatever the box accepts in one it accepts in the others. A size is also read as a size rather than as a run of characters: `3x1` finds buildings three wide and one long, and no longer takes a 3x12 or a 13x1 along with them.
- **A building that produces a boosted good names the right one.** The game does not name such a good outright: it sends a rule - so many steps along the chain from the good you are boosted in, at a given tier, as a common, sentient or ascended good - and the extension misread it twice over. It took the game's list of boosted goods to run tier 1, 2, 3, when the game sends tier 3 first, so a tier 1 rule came back with the tier 3 good; and it took the step count to move the tier, when what it moves is which of that tier's three goods is meant - the tier itself never changes. A Tinlug at level 18 pays out Cosmic Bismuth and was said to pay out Platinum. The rule is now read the way the game reads it, which puts the name right in the tooltip, the table, the Upgrade Finder and the Inventory alike.
- **Upgrade Finder: each figure in a resource cell is coloured by its own sign.** The gain per day and the gain per square shared one colour, decided by whether either of them was positive, so a replacement that gains per square while losing in total - or the reverse - showed the loss in the same green as the gain above it. Each is coloured on its own now: green for a gain, red for a loss, and muted where it rounds to nothing.

## v10.3.0
- **City ▸ Screenshot.** Saves the city as a PNG: what is unlocked plus one band of expansions around it, squared out to whole expansions — a city that has grown to the edges of the grid comes out grid and all. It is drawn afresh at 1:1 rather than copied off the screen, so it is the same picture whatever zoom you are at and whichever view you are in, with the labels and chapter icons in place. Download it, or copy it straight to the clipboard, ready to paste into Discord.
- **City Planner: an expiring building always says how long it has left.** The days-left text was a label that lost out to the level on chapter-specific buildings, so some expiring buildings showed it and some did not. It is now worked out as the grid is drawn: the label itself when nothing else names the block, otherwise a small line under it, next to the stage. Alongside it a bar along the bottom edge shows the life remaining — green past the halfway mark, orange down to a quarter, red below — on every expiring building, in both views.
- **City Planner: an evolving building's stage is in its tooltip.** It already drove the culture and population figures shown, but was never named; it now joins the line under the building's name. The isometric view's tooltip was leaving the stage out of the figures altogether, so an evolving building there reported its base culture and population; it reads the stage now.
- **City Planner:** Labels in both views are laid out by one rule, in tiles, so the two can no longer drift apart — and a few things came right with it: a building the catalogue does not know is drawn as a proper block rather than a floating label with nothing to pick up; the warning disc and the max-level tick appear on unlabelled buildings too; and the cursor shows an open hand at rest and a closed one while you carry, not the other way round.
- **Fellowship Adventure:** A badge production you have just started counts down from when you started it. The game reports a production's time left as of the moment it tells you about it, and the only clock the extension kept was the one from when the city loaded — so a production started a moment ago read as though it had been running since then.
- **Chat:** The search row that sticks to the top while you scroll no longer sits over the panel's own menus.

## v10.2.1
- **Safari: the extension ships complete.** The Mac app named the files to carry inside it one by one, in a list written out once and never revisited, so several of the scripts the extension asks for were simply absent — among them the overlay's own injected script and the code the overlay shares with the City tab — and those parts could not work on Safari however recently you had updated. The list is gone: whatever the build produces is what ships, so a file that is added or renamed is carried across on its own, and one that is dropped leaves. Chrome and Firefox were never affected.

## v10.2.0
- **City ▸ Export carries the research tree.** Aimed again at the [Chapter 25 planner](https://paviad.github.io/elvenar-ch25-planner/): the export now holds every technology of the chapter your city is in — its knowledge and goods cost, how much of each is still outstanding, and the edges joining it to its neighbours — so the planner reads the chapter as a graph rather than as a single total. The game only ever names the technologies it has opened, so what is researched, what can take knowledge now and what is still locked behind a predecessor are worked out against the tree itself. `ElvenAssist.researchResources()`, run by hand from the service worker console, prints the same graph as a table with what the chapter's goods have gone on beside what they still owe.
- **City Planner: the building under the mouse is outlined, and the +/- keys act on it.** The level keys used to reach only the building you were holding, so trying a residence a level higher meant picking it up, pressing a key and putting it back down. Hovering is enough now: + and - step the level where the building stands, Shift with them steps the stage of an evolving building, and the change goes into the Move Log so Ctrl+Z takes it back. A level that grows the footprint over a neighbour hands the building to you to place instead, since the alternative is a plan with two buildings on the same tiles. The keys still belong to the building you are carrying while a drag is in progress, and are left alone while you are typing in the search box.
- The outline is drawn once the whole grid is down rather than inside the hovered building's own block, so on a tight layout its neighbours no longer paint over most of the border. While a building is being carried the outline stands down — the copy on the cursor already has a ring of its own, and it follows a frame behind the mouse, which had every building it passed over lighting up for a frame. The hover is held by the building being dragged until it lands, and stays on it where it is dropped.
- **A city opens framed on its top-left corner.** The top-down view used to open centred on the grid, which for most cities is a view of empty ground. It now scrolls so that the leftmost and topmost buildings standing on the grid sit five squares in from the edges, and re-frames when you switch to another city.
- **A wonder's progress keeps up with the knowledge arriving in it.** When somebody donates to one of your ancient wonders the game pushes the news down its websocket rather than answering a request with it, and the extension only ever listened to the request traffic — so the figures it held stood still until the page was reloaded. In Swaps this showed up as a wonder asking for more than it had room for. Pushed responses now take the same road as the rest, which keeps every stored figure the game pushes current, not just this one.
- **Opening a wonder brings its figure back in line.** The push described above only reaches a tab the game is still talking to, and a tab left in the background long enough stops being told — so a wonder's standing could drift while you were away, with nothing short of a reload to settle it. The window you open on the wonder itself asks the server outright, and that answer is now taken as the current figure, however much was missed in the meantime.
- The same news arriving over the game's websocket is acted on once rather than five times. The game sends a notification several times over — one contribution to a wonder arrives as five separate messages saying the same thing — and each was being processed and written to storage in full. Nothing stored was wrong, since what these carry is a state rather than a change to it, so the fifth said exactly what the first did; it was simply doing all of it five times. Frames were also being read once for every listener the game had registered, which is fixed alongside.
- **Swaps:** A request of yours that had already been answered could go on being subtracted from a wonder's room until the thread was fetched again. The mail list alone is enough to know better: a thread the game reports as having moved on has been posted in, and a post after yours is the payment.
- **Swaps:** A wonder building its new level reads "upgrading" rather than naming an amount to ask for. The game opens the next level's requirement while the building is still going up, so one you have only just finished would otherwise appear as a whole fresh round waiting to be asked for.
- **Swaps:** The Vestige of Eternity is no longer offered in the list of wonders to ask for. It is levelled by a mechanism of its own at every level, so a swap thread has nothing to give it.
- **City Planner:** The Vestige of Eternity is recognised on a translated client. It stands outside the city grid by design and was exempted from the misplaced-building check by its English name, so on any other language it was counted as out of grid and its output left out of the city totals. Both places now hold it by the game's own id.
- **Less of the extension is loaded into the game page.** Two content scripts — one of which runs on every Elvenar page before anything else — were pulling in a 3.65 MB bundle of libraries and using nothing from it. Each is a kilobyte of its own; they now load as such.
- **The build can no longer ship a stale copy of shared code.** The chunk shared between the overlay and the tab had no name of its own, so it was filed under a number that moved whenever the code inside it changed, while three manifests went on naming the old one by hand — and since the output folder was never emptied, the previous build's copy was still there to be loaded. The chunks are named after the parts that share them now, the output is cleared before each build, and every file the manifests and pages name is checked against what the build actually produced.

## v10.1.0
- **Swaps:** The wonder list now shows how much knowledge each of yours has room to be asked for, so you can pick a thread it fits. Requests nobody has answered yet come off that figure first — the game counts a wonder as needing knowledge that is already on its way to you, and asking twice for the same room leaves the giver's points to overflow.
- A request counts as unanswered while yours is the last post in its thread, since the chain gives to whoever posted last. Nothing is stored, so the figure holds steady at the moment you are paid instead of jumping: the payer's post retires the request and lifts the wonder's total by the same amount.
- Copying a request pins that wonder above the debts to watch while you work through the threads; it falls as you post and reads "full" when there is no room left. Dismiss one with the cross on it, or all of them with "Clear all".
- "Clear all" in Swaps now collapses the helper window, the way "Mark all as read" does in Chat — the list is empty at that point, so the panel has nothing left to show.
- **The overlay says when it is not ready** — Collapsed, the panel was an icon and a plus whether the game had sent city data or not. An hourglass now sits in the header until the data lands, and the icon is crossed out once the extension itself is out of reach, which is what reloading, updating or disabling it does to the scripts already sitting in an open page. Until now a dead helper looked exactly like a live one.
- **City ▸ Export carries the rest of the city** — Aimed at chapter 25: the [Chapter 25 planner](https://paviad.github.io/elvenar-ch25-planner/), released alongside this, reads the file in rather than having its figures entered by hand. The export names the chapter the city is in and, alongside the layout, what you are holding: nox, sapphires, prosperity spent and unspent, the Wisdoms, time boosters by size, Generous Guests and Portal Profits. Each building says when it expires, when its enchantment runs out, and when the neighbourly help on it ends — an enchantment on an unvisited building buys nothing, so which is which matters. Stamped `schema_version: 2` with the time it was taken.
- **Tourny survives a page refresh** — Tournament data was dropped on every write, so the tab came back empty after a reload and stayed that way until the game happened to resend it. It is kept now; province information is still discarded whenever a level moves on, and upgrade timers are stored as absolute times, so a reloaded copy still counts down correctly.
- **Trade:** The tab stopped taking the panel over by itself. The game refetches the trade list on its own — while the trader is open, after an offer is posted or taken, on a re-sync — and usually gets back what it already had; the auto-open now waits for a list that actually reads differently.
- **Fellowship Adventure:** The enchantment bonus and the MM toggle are saved again. Both were written to a key nothing read back, so they returned to their defaults on every visit. Badge counts also wait for those stored values now, instead of settling on whichever of two passes — defaults or stored — happened to finish last.
- **Fellowship Adventure:** A badge the timeline has no sprite for is skipped rather than taking the whole timeline down.
- **City Planner:** Building from the inventory now works against the layout as it stands, not the one loaded when the tab opened. The empty-square count is recounted when an expansion is unlocked instead of waiting for the next building to move. And autosave writes to the account the city belongs to — switching account between a move and its save could put the new layout in the old city.
- **A bad response no longer stops everything** — One unexpected shape in the game's data would end processing for the whole session, silently, until the extension happened to restart. It now costs the single message that failed, and the message type is named in the log. The injected script also releases the requests it has finished aggregating, which it never did — a game tab left open for hours was accumulating every city map and inventory dump along the way.
- **Clicking the icon opens the city that asked for it**, rather than occasionally landing on the first city in the account list.

## v10.0.0
- **New Feature: Tourny** — Added a "Tourny" tab to the in-game overlay that works out what to field against each tournament province, and what to train for the round ahead. Reachable with the chord Alt+C, T.
- **Counters:** Open a province on the Tournament Map in game and the tab suggests a squad for it — a blend across the five slots rather than five of a single unit, because the game accepts five different types, each sized by its own unit weight.
- Suggestions are read from the game's own battle balancing data, so they follow the real counter values for your units at the levels you have unlocked, rather than a fixed table.
- Where your troops cannot field the best answer, both are shown: the ideal composition to train towards, with what you hold set against what it asks for, and the strongest one you can actually field today.
- Each province shows its enemy lineup, how many of the five enemies your squad answers, and a grade for how well it does so.
- **Prep:** A briefing for the tournament running now and for the one coming next, switchable between the two — the enemy classes it favours, what to train from each of your military buildings with your current stock beside it, and battle tips.
- The tournament coming next is worked out from the fixed rotation (Marble, Steel, Planks, Crystal, Scrolls, Silk, Elixir, Magic Dust, Gems). The most recent one seen is remembered, so the rotation still names the next one between rounds.
- Training advice names your own units rather than the names in the guide, which change as units are promoted — so it points at the Divine Vallorian Guard you have, not the Vallorian Guard you had.
- Tournament guidance is distilled from a player guide by Sapphyre (Beta), Queen of Kelp Islands (Arendyll) and KibbleKat (Arendyll), credited in the tab and in the help dialog.
- **Help dialog** — Rebuilt around the panel list itself, so it stays current: every panel with its keyboard chord, and a short list of what is reached from elsewhere. It also opens in front of the helper window rather than behind it.
- **Panel size is remembered** — Resize the helper window by its bottom-right corner and it opens at that size next time, instead of going back to the default on every page load.
- A new button in the overlay header resets the panel to one of two sizes: Small (400 × 600), the size the panel has settled at in practice, or Large (630 × 800), which fits the Chat, Messages and Swaps views comfortably. The size in use is ticked.
- The saved size is per browser, not per account, and only your own resizes are saved — a view that grows the panel to fit itself does not overwrite the size you chose.
- **New Feature: Swaps** — Added a "Swaps" button to the Messages tab, alongside Inbox and Outbox, that tallies your knowledge point swap debts automatically.
- Post exactly "&lt;Ancient Wonder&gt; please" in a swap thread and whoever posted before you is added to the list, with the amount read from the thread title and the wonder they asked for.
- Wonder names come from the game's own building catalog, so they match whatever language you play in.
- A button in the Swaps header lists the ancient wonders standing in your city and copies "&lt;wonder&gt; please" to the clipboard, so the exact wording is never mistyped. It stays behind a button rather than taking up room in the list.
- Amounts are read from the number next to "KP" in the title, handling the usual spread of thread names ("60 KP Thread", "10KP SWAP THREAD - AUGUST"). Titles with no readable amount, or two of them, are listed separately instead of being counted.
- The list starts empty and fills only as you post, so rounds you did before enabling it are left alone. Tick rows off as you donate to keep your place, then use "Clear all" once you have repaid everybody — clearing is manual, since the extension can see your posts but not your donations.
- Debts are grouped by the player you owe, since the same player can come up in several threads and you repay them in one visit. Each card shows what they are owed in total, broken down per thread with the wonder each one asked for.
- Consecutive posts of your own count as changing your mind about which wonder you want, not as a second debt.
- Reachable through the existing Messages chord (Alt+C, M), then the Swaps button.

## v9.0.0
- **New Feature: Upgrade Finder** — A fourth view in the City Planner toolbar, beside Top-Down, Isometric and Table, that compares the event buildings sitting in your inventory against the ones you have placed and lists only the swaps that cannot lose. Open your in-game inventory once (the Summonings tab) so it has something to work from.
- A suggestion has to match or beat the placed building on mana, seeds, orcs, unurium, nox and culture, never cost population, and do more per square — so a larger building has to earn its extra ground. A building that trades one resource for another is not offered.
- Switchable production is respected: a building that switches between products is only replaced by one that covers every option. Set, evolving and expiring buildings already in your city are left alone, as are the ones you can simply build.
- A 1xN building is never offered in place of one that is at least two tiles on both sides, since it collects less neighbourly help.
- Every resource shows the gain per day and, underneath, the gain per square; hover a figure for the before and after it came from. Anything outside the tracked resources — coins, supplies, goods, spell fragments — is listed under each building, so a swap cannot quietly give something up.
- Evolving replacements are measured at the highest stage your artifacts can actually reach, and the row says which: "Stage 1 to 5 (max)" against "Stage 1 to 3 of 10".
- The Size column is coloured by fit — green where the replacement drops into the footprint it inherits, red where it grows — and sorting it puts the swaps that keep the footprint first.
- Group the rows by either the placed building or the inventory item; each copy groups on its own, so two of the same building can be dealt with separately.
- **Replace** removes the placed building and hands you the replacement ready to position, at the evolved stage the row was compared at. The vacated squares are marked in red and the view jumps there at 1:1. Placing it is yours, as is making room when it is larger — nothing changes in your real city.
- **Unlock expansions from the planner** — Edit ▸ Unlock Area shades the locked 5×5 expansions and lets you click one to unlock it; right-clicking a locked expansion offers the same action. It goes through the move log, undo/redo and autosave like any other edit.
- **City toolbar reorganised** — File and delete actions collapsed into a City menu, and the actions that change the city's contents into a separate Edit menu.
- **Messages:** A reply posted in the game now appears in the thread automatically, and the thread sorts back to the top.
- **A drag no longer redraws the city** — Dragging a block re-renders that block instead of every block on the grid, with the whole-city derivations and per-block catalog lookups kept off the drag path entirely.
- The upgrade list keeps its table headers live while rows are recomputed, and shows progress while regrouping, so a long recount no longer looks like a freeze.
- NEW badges retired from the older features, and moved onto the City tab and Help while the Upgrade Finder is new.

## v8.9.0
- **New Feature: Messages** — Added a "Messages" tab to the in-game overlay for browsing your Inbox and Outbox. Includes a thread list with unread indicators and previews, a master/detail thread view (most recent first), and collapsible recipients.
- **Search:** Filter threads by any term and jump between every match with next/previous and a running match count; matches are highlighted inside the thread.
- Read status stays in sync: marking a message as read in the game clears its unread indicator here.
- Replies posted in the game appear in the thread automatically.
- Messages are captured live from the game and saved per-account (no history kept — the latest data overwrites the previous snapshot).
- Shows a "saved view" notice until you open the in-game Messages window, since the game only sends message data when its icon is clicked.
- Keyboard chord navigation (Alt+C, M) to jump straight to the Messages tab.
- Message text now preserves line breaks and blank lines.

## v5.9.0
- **Inventory:** Added "Copy Table" button to export inventory as tab-separated values (TSV) for easy spreadsheet use.
- **Inventory:** Spell Fragments now scale with Magic Academy level; improved chapter/level detection for reward kits.

## v5.8.0
- **Main Feature:** Added padding around the city grid, allowing players to place buildings in a "temporary area" for easier relocation and city planning.
- **Secondary Feature:** Improved grid visualization and introduced an isometric view option for enhanced city layout clarity.
- Standardized code style: unified quote usage and improved formatting across TypeScript files.
- Refactored and reordered imports for better maintainability.
- Overlay store: added `viewMode` and `setViewMode` for grid visualization control.
- Made `guild_info` optional in user and player data models to prevent errors.
- UI/UX: Improved dialog and button rendering, and fixed background color logic in chat messages.
- Removed unused utility: `normalizeString.ts`.

## v5.7.0
- Indicate max building level for city chapter

## v5.6.0
- Show city provided vs required resources (culture, population, prosperity)

## v5.5.0
- New feature: Build menu (Alt+B)

## v5.4.0
- Performance optimizations

## v5.3.0
- Show stage on evolving buildings
- Fellowship Adventure: improved badge tracking and export features
- Added new controls to the Fellowship Adventure timeline
- Enhanced city data import/export reliability
- UI improvements for chat and overlay panels
- Various bug fixes and performance optimizations

## v5.2.1
- Fixed drag and drop data corruption bug
- While dragging, allow keyboard +, - and Del to change level or delete block

## v5.2.0
- Store visited cities
- Fellowship adventure export (work in progress)
- Ancient Wonder names obtained from goods query
- Send "mark as read" to server
- Fixed: Level change operations are no longer lost during save

## v5.1.0
- Add "jump to first unread" button to chat view
- Import/export save feature complete
- Add "next finish" to Fellowship Adventure timeline

## v5.0.1
- Only autoscroll chat to end when first expanding the panel
- Bind Alt+C by key code (removes keyboard language dependence)

## v5.0.0
- Mark all as read now also closes the overlay window
- Fellowship Adventure badge tracking
- Fixed: Chat view "mark all" and "jump to last" didn’t work properly
- Badge production timeline (work in progress)
- Show new messages separator

## v4.1.0
- Help dialog in overlay
- Compress big array in storage
- Chat message search
- Show only 30 messages by default, allow to show more (and less)
- Add Alt+C shortcut for chat view
- Add 'elvenassist-' prefix to all script names for due disclosure
- Chat view
