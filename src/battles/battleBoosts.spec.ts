import { BattleEffectConfig, resolveBoosts, toActiveBattleEffects } from './battleBoosts';

const NOW = 1_800_000_000_000;

const configs: BattleEffectConfig[] = [
  {
    effectId: 106,
    action: 'increase_troops_health',
    targets: ['self'],
    origins: ['B_Elves_AW1', 'B_Humans_AW1'],
    values: { '1': 0.03, '5': 0.11 },
    type: 'entities',
  },
  {
    effectId: 1001,
    action: 'strength_increase',
    targets: ['hb_lr_4', 'hb_lr_5', 'tg_lr_5'],
    origins: ['B_All_AW4'],
    values: { '10': 0.2 },
    type: 'entities',
  },
  {
    effectId: 500,
    action: 'strength_increase',
    targets: ['hb_ma_5', 'mc_ma_4'],
    origins: ['A_Evt_Expiring_Mage_Boost'],
    values: { '1': 0.5 },
    type: 'entities',
    name: 'Mage Damage',
  },
  {
    effectId: 303,
    action: 'strength_increase',
    targets: ['hb_lr_5'],
    values: { '1': 1 },
    type: 'potion_effect',
    source: 'pe_303',
    name: "General's Mayhem",
  },
  {
    effectId: 1660,
    action: 'after_battle_revive_unit',
    values: { '1': 0 },
    valuesStages: { '10': 0.1 },
    type: 'entities',
  },
];

const lookups = {
  configs,
  entityTypes: {
    '372': { cityentityId: 'B_Humans_AW1_5', level: 5 },
    '400': { cityentityId: 'B_All_AW4_10', level: 10 },
    '501': { cityentityId: 'A_Evt_Expiring_Mage_Boost_1' },
    '600': { cityentityId: 'B_Pet_Twilight_10', stage: 10 },
  },
  potionBoosts: { pe_303: 20 },
  sources: {} as Record<string, number>,
  unitTypeIds: ['hb_lr_5', 'mc_ma_4'],
  now: NOW,
};

describe('toActiveBattleEffects', () => {
  it('keeps only the effects that change fights, with an end time for those that run out', () => {
    const effects = toActiveBattleEffects(
      [
        { confId: 106, actionId: 'increase_troops_health', level: 5, ownerId: '372', owner: 'city_entity' },
        { confId: 9, actionId: 'manufactories_production_boost', level: 3, ownerId: '1', owner: 'city_entity' },
        { confId: 500, actionId: 'strength_increase', ownerId: 501, owner: 'city_entity', remainingTime: 60 },
      ],
      NOW,
    );
    expect(effects.map((e) => e.confId)).toEqual([106, 500]);
    expect(effects[1]).toMatchObject({ ownerId: '501', endTime: NOW + 60_000 });
    expect(effects[0].endTime).toBeUndefined();
  });
});

describe('resolveBoosts', () => {
  it('names a wonder by its building and values it at its level, for every unit', () => {
    const [boost] = resolveBoosts(
      [
        {
          confId: 106,
          actionId: 'increase_troops_health',
          level: 5,
          ownerId: '372',
          owner: 'city_entity',
          type: 'ancient_wonder',
        },
      ],
      lookups,
    );
    expect(boost).toEqual({
      source: 'ancient_wonder',
      effectId: 106,
      action: 'increase_troops_health',
      origin: 'B_Humans_AW1_5',
      level: 5,
      value: 0.11,
    });
  });

  it('says which of the units fielded a targeted boost reaches', () => {
    const [boost] = resolveBoosts(
      [
        {
          confId: 1001,
          actionId: 'strength_increase',
          level: 10,
          ownerId: '400',
          owner: 'city_entity',
          type: 'ancient_wonder',
        },
      ],
      lookups,
    );
    expect(boost.appliesTo).toEqual(['hb_lr_5']);
    expect(boost.value).toBe(0.2);
  });

  it('finds the config of an effect without one from its building', () => {
    const [boost] = resolveBoosts(
      [
        {
          actionId: 'strength_increase',
          level: 1,
          ownerId: '501',
          owner: 'city_entity',
          type: 'expiring',
          endTime: NOW + 90_000,
        },
      ],
      lookups,
    );
    expect(boost).toMatchObject({
      source: 'expiring',
      effectId: 500,
      name: 'Mage Damage',
      value: 0.5,
      appliesTo: ['mc_ma_4'],
      remainingSeconds: 90,
    });
  });

  it('values a potion at its source, as the game does, rather than what the cauldron lists', () => {
    // A player's Mercenaries' Morale Boost: the cauldron listed 22.8%, the game gave 69.1%.
    const [boost] = resolveBoosts([{ confId: 303, actionId: 'strength_increase', level: 1, type: 'cauldron' }], {
      ...lookups,
      potionBoosts: { pe_303: 22.8 },
      sources: { pe_303: 0.691 },
    });
    expect(boost).toMatchObject({ source: 'potion', value: 0.691 });
  });

  it('falls back to what the cauldron lists for a potion whose source is not known', () => {
    const [boost] = resolveBoosts(
      [{ confId: 303, actionId: 'strength_increase', level: 1, type: 'cauldron' }],
      lookups,
    );
    expect(boost).toMatchObject({ source: 'potion', name: "General's Mayhem", value: 0.2, appliesTo: ['hb_lr_5'] });
  });

  it('values an evolving building at its stage', () => {
    const [boost] = resolveBoosts(
      [
        {
          confId: 1660,
          actionId: 'after_battle_revive_unit',
          stage: 10,
          ownerId: '600',
          owner: 'city_entity',
          type: 'entities',
        },
      ],
      lookups,
    );
    expect(boost).toMatchObject({ source: 'building', stage: 10, value: 0.1 });
  });

  it('leaves out what had already run out', () => {
    expect(
      resolveBoosts([{ confId: 500, actionId: 'strength_increase', level: 1, endTime: NOW - 1 }], lookups),
    ).toEqual([]);
  });
});
