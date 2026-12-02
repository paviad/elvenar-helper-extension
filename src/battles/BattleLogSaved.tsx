import React from 'react';
import BookmarkAddOutlinedIcon from '@mui/icons-material/BookmarkAddOutlined';
import BookmarksOutlinedIcon from '@mui/icons-material/BookmarksOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import {
  isShowing,
  readSavedFilters,
  SavedFilter,
  withoutSaved,
  withRenamed,
  withSaved,
  writeSavedFilters,
} from './battleSavedFilters';
import { HAIRLINE } from './battleTheme';

type View = Omit<SavedFilter, 'name'>;

interface BattleLogSavedProps {
  /** The filters, columns and sort the page shows now. */
  current: View;
  onApply: (view: View) => void;
}

type Naming = { mode: 'save' } | { mode: 'rename'; from: string };

/** The saved filters: apply one, save what is shown under a name, rename or delete one. */
export const BattleLogSaved = ({ current, onApply }: BattleLogSavedProps) => {
  const [saved, setSaved] = React.useState<SavedFilter[]>(() => readSavedFilters(localStorage));
  const [anchor, setAnchor] = React.useState<HTMLElement>();
  const [naming, setNaming] = React.useState<Naming>();
  const [name, setName] = React.useState('');

  const update = (next: SavedFilter[]) => {
    setSaved(next);
    writeSavedFilters(localStorage, next);
  };

  const showing = saved.find((s) => isShowing(s, current));
  const taken = (candidate: string) =>
    saved.some(
      (s) =>
        s.name.trim().toLowerCase() === candidate.trim().toLowerCase() &&
        !(naming?.mode === 'rename' && s.name === naming.from),
    );

  const startNaming = (next: Naming, initial: string) => {
    setAnchor(undefined);
    setName(initial);
    setNaming(next);
  };

  const finishNaming = () => {
    if (!naming || !name.trim()) return;
    update(naming.mode === 'save' ? withSaved(saved, { name, ...current }) : withRenamed(saved, naming.from, name));
    setNaming(undefined);
  };

  const replacing = naming?.mode === 'save' && taken(name);
  const refused = naming?.mode === 'rename' && taken(name);

  return (
    <>
      <Button
        size='small'
        variant='outlined'
        startIcon={<BookmarksOutlinedIcon />}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{ textTransform: 'none', borderColor: HAIRLINE, color: 'text.primary' }}
      >
        {showing ? `Saved: ${showing.name}` : 'Saved filters'}
      </Button>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(undefined)}>
        {saved.length === 0 && (
          <MenuItem disabled>
            <Typography variant='body2'>No saved filters yet</Typography>
          </MenuItem>
        )}
        {saved.map((s) => (
          <MenuItem
            key={s.name}
            selected={s === showing}
            onClick={() => {
              setAnchor(undefined);
              onApply({ filters: s.filters, columns: s.columns, sort: s.sort });
            }}
          >
            <ListItemText>{s.name}</ListItemText>
            <IconButton
              size='small'
              title='Rename'
              sx={{ ml: 2 }}
              onClick={(e) => {
                e.stopPropagation();
                startNaming({ mode: 'rename', from: s.name }, s.name);
              }}
            >
              <EditOutlinedIcon fontSize='small' />
            </IconButton>
            <IconButton
              size='small'
              title='Delete'
              onClick={(e) => {
                e.stopPropagation();
                update(withoutSaved(saved, s.name));
              }}
            >
              <DeleteOutlinedIcon fontSize='small' />
            </IconButton>
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={() => startNaming({ mode: 'save' }, showing?.name ?? '')}>
          <ListItemIcon>
            <BookmarkAddOutlinedIcon fontSize='small' />
          </ListItemIcon>
          <ListItemText>Save what is shown…</ListItemText>
        </MenuItem>
      </Menu>
      <Dialog open={!!naming} onClose={() => setNaming(undefined)} maxWidth='xs' fullWidth>
        <DialogTitle>{naming?.mode === 'rename' ? 'Rename the saved filter' : 'Save what is shown'}</DialogTitle>
        <DialogContent>
          {naming?.mode === 'save' && (
            <Typography variant='body2' sx={{ color: 'text.secondary', mb: 1 }}>
              The filters, the columns shown and the sort are saved together, for every city in this browser.
            </Typography>
          )}
          <TextField
            autoFocus
            fullWidth
            size='small'
            label='Name'
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !refused) finishNaming();
            }}
            error={refused}
            helperText={
              refused
                ? 'Another saved filter has this name.'
                : replacing
                  ? 'A saved filter has this name; saving replaces it.'
                  : ' '
            }
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNaming(undefined)}>Cancel</Button>
          <Button variant='contained' disabled={!name.trim() || refused} onClick={finishNaming}>
            {replacing ? 'Replace' : naming?.mode === 'rename' ? 'Rename' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
