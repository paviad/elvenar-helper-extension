import React from 'react';
import AddLocationIcon from '@mui/icons-material/AddLocation'; // For placing buildings
import AssessmentIcon from '@mui/icons-material/Assessment'; // For stats/analysis

import GroupWorkIcon from '@mui/icons-material/GroupWork'; // For grouping/aggregation
import MonetizationOnIcon from '@mui/icons-material/MonetizationOn'; // For resale/value
import SearchIcon from '@mui/icons-material/Search';
import { Box, Divider, List, ListItem, ListItemText, Typography } from '@mui/material';

export const InventoryManager = () => (
  <Box>
    <Typography variant='h4' gutterBottom>
      Inventory Manager Guide
    </Typography>
    <Typography component='p' variant='body1' gutterBottom>
      The Inventory Manager transforms your cluttered inventory into a powerful, searchable database. It helps you make
      informed decisions about what to place, what to keep, and what to disenchant.
    </Typography>

    <Divider sx={{ my: 2 }} />

    {/* Search & Filter */}
    <Typography variant='h6' gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <SearchIcon color='primary' fontSize='small' /> Finding Items
    </Typography>
    <List dense disablePadding>
      <ListItem>
        <ListItemText
          primary='Smart Search'
          secondary="Filter your inventory instantly by typing part of a name (e.g., 'Unicorn') or a building type."
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Type Filtering'
          secondary="Use the dropdown menu to see only specific categories of items, such as 'Items' or 'Buildings'."
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Tome contents'
          secondary="Each Tome is followed by what it can be opened for, with the Tome named under each row. Tome buildings are typed 'Building (Tome)' and show the size, output and resale value they would have at the chapter the Tome was won in; they have no Place button until the Tome is opened. Artifacts, goods and resource choices are typed 'Item (Tome)', 'Good (Tome)' and 'Choice (Tome)', one row per pick: '4 Royal Restoration' counts in the RR column, an artifact shows its spell fragments. A choice the game sizes to a chapter, such as the resources of a Tome of the Plentiful or the wonders of a Tome of Great Wonders, shows what it gives in the chapter the Tome was won in - '800,000 Mana' - as the game offers it; a Rune Shard is named for its wonder. Until the game has been loaded once with this version, a choice shows only the Tome's multiplier ('Mana ×10'). Search for the Tome's name to see everything in it, or turn off 'Tome Contents' to see only what is in hand."
        />
      </ListItem>
    </List>

    <Box
      sx={{
        mt: 2,
      }}
    />

    <Typography variant='h6' gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <AddLocationIcon color='primary' fontSize='small' />
      City Planner Integration
    </Typography>
    <List dense disablePadding>
      <ListItem>
        <ListItemText
          primary='Place Buildings Directly'
          secondary='Found the perfect building? Click the "Place" button in the Actions column to navigate directly to the City layout with that specific building ready to be placed.'
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Placement Requirements'
          secondary='To place a building, you must select a specific instance of it. If you have "Aggregate by Name" turned on, you will need to toggle it off to reveal the individual "Place" buttons for each chapter/level variant.'
        />
      </ListItem>
    </List>

    <Box
      sx={{
        mt: 2,
      }}
    />

    {/* Building Stats */}
    <Typography variant='h6' gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <AssessmentIcon color='primary' fontSize='small' /> Building Statistics
    </Typography>
    <List dense disablePadding>
      <ListItem>
        <ListItemText
          primary='Production & Provisions'
          secondary='The table displays exactly what each building provides (Population, Culture) and produces (Mana, Seeds, Orcs, etc.).'
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Per Square Analysis'
          secondary="Toggle the 'Show per square' switch to normalize values. This is crucial for efficiency comparison—seeing which building gives the most Population per tile is often more important than the raw total."
        />
      </ListItem>
    </List>

    <Box
      sx={{
        mt: 2,
      }}
    />

    {/* Aggregation */}
    <Typography variant='h6' gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <GroupWorkIcon color='primary' fontSize='small' /> Aggregation
    </Typography>
    <List dense disablePadding>
      <ListItem>
        <ListItemText
          primary='Group by Name'
          secondary="Toggle 'Aggregate by Name' to combine multiple items of the same type (e.g., if you have 5 'Mana Huts' across different chapters). This shows you the total potential output of all copies combined."
        />
      </ListItem>
    </List>

    <Box
      sx={{
        mt: 2,
      }}
    />

    {/* Resale & Disenchanting */}
    <Typography variant='h6' gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <MonetizationOnIcon color='primary' fontSize='small' /> Value Analysis
    </Typography>
    <List dense disablePadding>
      <ListItem>
        <ListItemText
          primary='Resale Value (CC & RR)'
          secondary='See at a glance which event buildings can be sold to the Magic Academy for valuable Combining Catalysts (CC) or Royal Restoration (RR) spells.'
        />
      </ListItem>
      <ListItem>
        <ListItemText
          primary='Disenchant Value'
          secondary="The 'Spell Fragments' column shows exactly how many fragments you will gain by disenchanting an item, helping you quickly identify low-value fodder for crafting."
        />
      </ListItem>
    </List>
  </Box>
);
