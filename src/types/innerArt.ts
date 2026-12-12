export type ElementType = 'metal' | 'wood' | 'water' | 'fire' | 'earth';

export type ElementCounts = Record<ElementType, number>;

export type GameMode = 'pve' | 'pvp';

export type DamageType = 'physical' | 'internal';

export type CombatRole = 'dps' | 'tank' | 'healer';

export type SubstatKey =
  | 'attack'
  | 'mainStat'
  | 'agility'
  | 'minMaxAttack'
  | 'bossRestraint'
  | 'breakDefense'
  | 'crit'
  | 'hit'
  | 'elementAttack'
  | 'schoolElement'
  | 'vitality'
  | 'endurance'
  | 'breakShield'
  | 'airShield'
  | 'defense'
  | 'maxHp'
  | 'schoolRestraint'
  | 'schoolDefense';

export interface StatRange {
  min: number;
  max: number;
  unit: 'flat' | 'percent';
}

export interface BossPreset {
  nameZh: string;
  nameVi: string;
  defense: number;
  antiRestraint: number;
  antiElement: number;
  antiCrit: number;
  block: number;
  defenseCoe: number;
  antiElementCoe: number;
  fullHitCoe: number;
  critLeftCoe: number;
  critRightCoe: number;
  fullHit: number;
  airShield: number;
  defenseLimitRate: number;
}

export interface InnerArtDefinition {
  id: string;
  nameVi: string;
  nameZh: string;
  primaryElement: ElementType;
  defaultElements: Partial<ElementCounts>;
  rarity: 'gold' | 'rare';
  role: 'dps' | 'tank' | 'healer' | 'support' | 'universal';
  baseTraitGain: number;
  lingyunGain: number;
  traitDescVi: string;
  minVersion: string;
  maxVersion: string;
}

export interface VersionDataset {
  id: string;
  version: string;
  label: string;
  shortLabel: string;
  season: number;
  cnReleaseDate: string;
  vngReleaseDate: string;
  isDefault: boolean;
  dataSource: string;
  sourceCommit: {
    fullHash: string;
    shortHash: string;
    commitDate: string;
    subject: string;
  };
  secondaryCommit?: {
    fullHash: string;
    shortHash: string;
    commitDate: string;
    subject: string;
  };
  sourceFiles: string[];
  milestoneNote: string;
  unlockedClasses: string[];
  features: {
    artifactSystem: boolean;
    longyinWeiting: boolean;
    wuyunSystem: boolean;
    statSquish: boolean;
  };
  statRanges: Record<SubstatKey, StatRange>;
  kiUpdateMaxRates?: Record<string, number>;
  bossPresets: BossPreset[];
  recommendedBenchmarks: {
    hitCap: number;
    breakDefenseTarget: number;
    critTarget: number;
  };
  formula: {
    hitModel: 'v13' | 's2' | 's4';
    defenseFloorRate: number;
    mainStatToAttack: number;
    mainStatToBreakDef: number;
    agilityToCrit: number;
    agilityToHit: number;
  };
  innerArts: InnerArtDefinition[];
}

export interface StanceDefinition {
  id: string;
  nameVi: string;
  nameZh: string;
  role: CombatRole;
  descriptionVi: string;
  /** True for Long Ngâm Trọng Kiếm / Kiếm Ý which gets Phá Không · Uy Đình boost from v2.2.1+ */
  hasWeitingSynergy?: boolean;
  preferredZhouTian: {
    pve: [ElementType, ElementType];
    pvp: [ElementType, ElementType];
  };
  /** Relative stat weights (1.00 = 1 full standard T1 line baseline, e.g. max Công Kích) */
  weights: {
    pve: Partial<Record<SubstatKey, number>>;
    pvp: Partial<Record<SubstatKey, number>>;
  };
  /** Preferred inner art IDs receiving small synergy bonus */
  preferredArts: {
    pve: string[];
    pvp: string[];
  };
}

export interface ClassDefinition {
  id: string;
  nameVi: string;
  nameZh: string;
  damageType: DamageType;
  elementFlavorVi: string;
  minVersion: string;
  stances: StanceDefinition[];
}

export interface SubstatInput {
  key: SubstatKey;
  value: number;
}

export interface CharacterBenchmarks {
  currentHit: number | null;
  currentBreakDefense: number | null;
}

export interface InnerArtItem {
  uid: string;
  artId: string;
  elements: ElementCounts;
  substats: [SubstatInput, SubstatInput, SubstatInput, SubstatInput];
  hasLingyun: boolean;
  versionId: string;
  note?: string;
  createdAt: number;
}

export type TierGrade = 'S' | 'A' | 'B' | 'C';

export interface SubstatBreakdown {
  key: SubstatKey;
  value: number;
  maxValue: number;
  rollPercent: number; // 0..100+
  baseWeight: number;
  effectiveWeight: number;
  equivalentLines: number;
  status: 'optimal' | 'good' | 'marginal' | 'overcap' | 'wasted';
  noteVi?: string;
}

export interface CapWarning {
  type: 'hit_overcap' | 'break_def_low' | 'weiting_active' | 'version_mismatch';
  severity: 'warning' | 'info';
  messageVi: string;
}

export interface EvaluationResult {
  equivalentLines: number;
  substatLinesOnly: number;
  traitLines: number;
  lingyunLines: number;
  score: number; // 0..100
  tier: TierGrade;
  estimatedGainPercent: number;
  breakdown: SubstatBreakdown[];
  warnings: CapWarning[];
  summaryVi: string;
  weitingApplied: boolean;
}

export interface ZhouTianTarget {
  id: string;
  labelVi: string;
  primary: ElementType;
  secondary: ElementType;
  requiredPrimary: number; // default 12 (3 Chu Thiên)
  requiredSecondary: number; // default 12 (3 Chu Thiên)
}

export interface LoadoutSolution {
  items: InnerArtItem[];
  evaluations: EvaluationResult[];
  elementTotals: ElementCounts;
  activatedZhouTian: { element: ElementType; level: 1 | 2 | 3 }[];
  totalScore: number;
  averageScore: number;
  totalEquivalentLines: number;
  totalEstimatedGainPercent: number;
  meetsTarget: boolean;
  target: ZhouTianTarget;
}
