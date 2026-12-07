import React from 'react';
import FilterAltIcon from '@mui/icons-material/FilterAlt';
import ShieldIcon from '@mui/icons-material/Shield';
import TableChartIcon from '@mui/icons-material/TableChart';
import { Box, Divider, List, ListItem, ListItemText, Typography } from '@mui/material';

export const BattleLog = () => (
  <Box>
    <Typography variant='h4' gutterBottom>
      Battle Log Guide
    </Typography>
    <Typography component='p' variant='body1' gutterBottom>
      The Battle Log page keeps a record of every fight you fight in tournaments, on the world map and in the spire, so
      you can see what worked, what it cost and what it paid.
    </Typography>

    <Divider sx={{ my: 2 }} />

    <Typography variant='h6' gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <ShieldIcon color='primary' fontSize='small' /> What is recorded
    </Typography>
    <List dense disablePadding>
      <ListItem>
        <ListItemText
          primary='Each fight'
          secondary='When and where it was fought (tournament province and round, world map province and encounter, or spire floor and point), whether you used Auto fight, Auto on the battle screen or played it by hand, and whether you won or lost. Fights you surrender are left out. A spire fight has one row per wave.'
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Both armies'
          secondary='Your troops with their levels and the enemy squads, how many units each squad started and ended with, how many died, and how many were healed straight after the fight. The table shows how many units each side lost, and the loss rate of each.'
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='The boosts that were running'
          secondary='Ancient Wonders such as the Sanctuary and Needles of the Tempest, expiring buildings, potions, spire effects and evolving buildings, with their levels, values and time left.'
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Attack and HP boosts'
          secondary="The attack boosts shown are the ones the game lists as running: the game does not show the attack boost inside a fight. The observed HP boost is checked against the fight itself, by comparing your units' hitpoints with the unit type's own. The game drops the fraction of a hitpoint, so when the listed HP boosts give the fight's hitpoints the listed figure is shown; when they do not, the figure the fight shows is, marked ⚠. Hover over it to see both."
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Rewards and revive cost'
          secondary="What each fight paid and the diamonds the game asked to revive your losses. The game pays fights played on the battle screen only when the world map is next opened, so their rewards appear then. Tournament points are shown as the game listed them for each fight, the encounter's and the province round's apart, with the fellowship's score straight after; the score the game credits you can be lower, and the fellowship's tournament tab has the real one."
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Per city, from now on'
          secondary='The log is kept for each city separately and starts with the first fight after this version is installed. Fights from before cannot be recovered.'
        />
      </ListItem>
    </List>

    <Box sx={{ mt: 2 }} />

    <Typography variant='h6' gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <FilterAltIcon color='primary' fontSize='small' /> Filtering and summaries
    </Typography>
    <List dense disablePadding>
      <ListItem>
        <ListItemText
          primary='Filtering'
          secondary="Click the filter icon by a column's name: text columns filter by what they contain, lists by the values you tick, figures by at least and at most, and dates by from and to. Columns with several values, such as the troops a fight fielded, match any of the ticked values, or all of them with the switch. Every column can be filtered from Columns and filters, shown or not."
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='By tournament or spire'
          secondary='The Tournament/Spire column says which tournament or spire each fight was in: This tournament, Last tournament, This spire, Last spire, and older ones by their dates. A tournament runs from Tuesday to Saturday and a spire from Sunday to Friday. Filter it to see one tournament or spire at a time, or tick several; it is hidden at first, and can be filtered from Columns and filters all the same. World map fights are filtered by their date.'
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Summary'
          secondary='The tiles at the top add up the battles the filters leave: the win rate, units sent, your dead, healed and lost, your loss rate against that of the enemy, the exchange ratio (enemy units lost for each unit of yours lost), revive cost and rewards. The tabs break them down by kind, tournament round, spire floor and wave, your troops, the enemy troops and classes faced and the day. Your troops and Enemy troops count the squads of each unit and their share of all the squads, so you can see what you send and what you face most; like everything in the summary, they follow the filters. Click a row there to show only those battles; click it again to undo.'
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Clear filters'
          secondary='Removes every filter at once. The count above the table says how many of the battles are shown.'
        />
      </ListItem>
    </List>

    <Box sx={{ mt: 2 }} />

    <Typography variant='h6' gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <TableChartIcon color='primary' fontSize='small' /> Table and export
    </Typography>
    <List dense disablePadding>
      <ListItem>
        <ListItemText
          primary='Columns and sorting'
          secondary="Choose the columns to show in Columns and filters. Click a column's name to sort by it, and again to turn the order round."
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Details'
          secondary='Click a battle to see everything about it: your army against the enemy squad by squad, each with a bar of the units that survived, were healed and were lost, the boosts that were running by where they come from, the rewards and the revive cost.'
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Saved filters'
          secondary='Saved filters, beside Columns and filters, keeps what you are looking at under a name: the filters, the columns shown and the sort. Pick one to see it again with a click, on any city in this browser; the button shows its name while it is in use. Saving under a name already used replaces it, and each can be renamed or deleted from the list. A filter on This tournament or This spire stays on the current one as the weeks go by.'
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Older months'
          secondary='The page reads the last three months with fights in them, so it stays quick however long you play. When there are more, the line above the table says since when it shows them; Show all months reads the rest, and Recent months only goes back.'
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Export'
          secondary='CSV downloads the battles shown, one row each with every column, for a spreadsheet. JSON downloads them with everything recorded. Only the months read are exported, so choose Show all months first to export older fights.'
        />
      </ListItem>
    </List>
  </Box>
);
