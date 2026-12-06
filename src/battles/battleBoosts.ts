import { BattleBoost, BoostSource } from './battleRecord';

/** The effects that change fights or what they pay, which are all the battle log keeps of the game's effects. */
export const BATTLE_ACTIONS = [
  'strength_increase',
  'increase_troops_health',
  'after_battle_revive_unit',
  'instant_revive',
  'tournament_points_boost',
  'tournament_cooldown_reduction',
  'reward_per_x_tournament_encounter',
  'rune_shard_chance_per_tournament_encounter',
  'spire_stage_effect_increase',
];

export const isBattleAction = (action: string | undefined) => !!action && BATTLE_ACTIONS.includes(action);

/** What is kept of the game's effect configs for battle effects. */
export interface BattleEffectConfig {
  effectId: number;
  action: string;
  /** Unit type ids. Absent, or `self`: every unit. */
  targets?: string[];
  values?: Record<string, number>;
  valuesStages?: Record<string, number>;
  /** `entities`, `potion_effect`, `spire`, … */
  type?: string;
  /** For potions, the potion effect's id, e.g. `pe_303`. */
  source?: string;
  origins?: string[];
  name?: string;
}

/** An effect the player has running, as the startup data and `EffectsService/update` list it. */
export interface ActiveBattleEffect {
  confId?: number;
  actionId: string;
  level?: number;
  stage?: number;
  ownerId?: string;
  owner?: string;
  /** `ancient_wonder`, `expiring`, `cauldron`, `spire`, … */
  type?: string;
  permanent?: boolean;
  /** When it runs out, epoch ms. Absent for effects that do not. */
  endTime?: number;
}

/** The raw effect as the game sends it. Numbers the game leaves out are 0. */
export interface EffectVO {
  confId?: number;
  actionId?: string;
  level?: number;
  stage?: number;
  ownerId?: string | number;
  owner?: string;
  type?: string;
  permanent?: boolean;
  remainingTime?: number;
}

export const toActiveBattleEffects = (effects: EffectVO[] | undefined, now: number): ActiveBattleEffect[] =>
  (effects ?? [])
    .filter((e) => isBattleAction(e.actionId))
    .map((e) => ({
      confId: e.confId,
      actionId: e.actionId!,
      level: e.level,
      stage: e.stage,
      ownerId: e.ownerId === undefined ? undefined : String(e.ownerId),
      owner: e.owner,
      type: e.type,
      permanent: e.permanent,
      endTime: e.remainingTime ? now + e.remainingTime * 1000 : undefined,
    }));

export interface BoostLookups {
  configs: BattleEffectConfig[];
  /** The game's building id (`cityentity_id`) of each city entity, by entity id. */
  entityTypes: Record<string, { cityentityId: string; level?: number; stage?: number }>;
  /** Potion effect strengths by potion effect id (`pe_303`), as the cauldron last listed them. */
  potionBoosts: Record<string, number>;
  /**
   * The game's effect sources by name, as `EffectsService` gives them: an effect whose config names
   * a source (a potion's `pe_317`) is worth its listed value times the source's.
   */
  sources: Record<string, number>;
  /** The player's unit types in the fight. */
  unitTypeIds: string[];
  now: number;
}

const sourceOf = (effect: ActiveBattleEffect, config: BattleEffectConfig | undefined): BoostSource => {
  if (effect.type === 'ancient_wonder') return 'ancient_wonder';
  if (effect.type === 'expiring') return 'expiring';
  if (effect.type === 'cauldron' || config?.type === 'potion_effect') return 'potion';
  if (effect.type === 'spire' || effect.owner === 'spire' || config?.type === 'spire') return 'spire';
  if (effect.owner === 'city_entity') return 'building';
  return 'other';
};

/** A potion's strength as the cauldron lists it, which may be a percentage or a fraction. */
const asFraction = (boost: number) => (boost > 2 ? boost / 100 : boost);

const valueOf = (
  effect: ActiveBattleEffect,
  config: BattleEffectConfig | undefined,
  source: BoostSource,
  potionBoosts: Record<string, number>,
  sources: Record<string, number>,
): number | undefined => {
  // As the game reckons it: a config with a source is its value, at level 1 when it has only that
  // one, times the source's. A potion's own strength is its source's, not what the cauldron lists.
  if (config?.source && sources[config.source] !== undefined) {
    const keys = Object.keys(config.values ?? {});
    const listed = keys.length === 1 && keys[0] === '1' ? config.values!['1'] : config.values?.[String(effect.level)];
    if (listed !== undefined) {
      return Math.round(listed * sources[config.source] * 1e6) / 1e6;
    }
  }
  // Without the source, the cauldron's listing is the best there is, though it can fall short.
  if (source === 'potion' && config?.source && potionBoosts[config.source] !== undefined) {
    return asFraction(potionBoosts[config.source]);
  }
  if (!config) {
    return undefined;
  }
  const byLevel = effect.level ? config.values?.[String(effect.level)] : undefined;
  const byStage = effect.stage ? config.valuesStages?.[String(effect.stage)] : undefined;
  if (byLevel === undefined && byStage === undefined) {
    return undefined;
  }
  return (byLevel ?? 0) + (byStage ?? 0);
};

/** A city entity's building id carries its level (`B_Humans_AW1_5`); an effect's origins do not. */
const isOfBuilding = (cityentityId: string, origin: string) =>
  cityentityId === origin || cityentityId.startsWith(`${origin}_`);

/** The boosts running when a fight was fought, each with what it reaches among the units fielded. */
export const resolveBoosts = (effects: ActiveBattleEffect[], lookups: BoostLookups): BattleBoost[] => {
  const byId = new Map(lookups.configs.map((c) => [c.effectId, c]));
  return effects
    .filter((e) => e.endTime === undefined || e.endTime > lookups.now)
    .map((effect) => {
      const entity = effect.owner === 'city_entity' && effect.ownerId ? lookups.entityTypes[effect.ownerId] : undefined;
      const config =
        (effect.confId !== undefined ? byId.get(effect.confId) : undefined) ??
        lookups.configs.find(
          (c) =>
            c.action === effect.actionId && !!entity && !!c.origins?.some((o) => isOfBuilding(entity.cityentityId, o)),
        );
      const source = sourceOf(effect, config);
      const targets = config?.targets?.filter((t) => t !== 'self');
      const boost: BattleBoost = {
        source,
        effectId: config?.effectId ?? effect.confId ?? 0,
        action: effect.actionId,
        name: config?.name,
        origin: entity?.cityentityId,
        level: effect.level || entity?.level || undefined,
        stage: effect.stage || entity?.stage || undefined,
        value: valueOf(effect, config, source, lookups.potionBoosts, lookups.sources),
        appliesTo: targets?.length ? lookups.unitTypeIds.filter((id) => targets.includes(id)) : undefined,
        remainingSeconds:
          effect.endTime !== undefined ? Math.max(0, Math.round((effect.endTime - lookups.now) / 1000)) : undefined,
      };
      return Object.fromEntries(Object.entries(boost).filter(([, v]) => v !== undefined)) as unknown as BattleBoost;
    });
};
