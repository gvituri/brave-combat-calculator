"use client"

import React, { useState, useMemo } from 'react';
import { Swords, Shield, Users, TrendingUp, Heart, Zap } from 'lucide-react';

type Element = 'none' | 'fire' | 'water' | 'wind' | 'earth';
type WeaponType = 'sword' | 'dagger' | 'mace' | 'axe';

interface Attributes {
  con: number;
  str: number;
  end: number;
  dex: number;
  agi: number;
}

interface Monster extends Attributes {
  name: string;
  baseLevel: number;
}

interface Gear {
  name: string;
  element: Element;
  con?: number;
  str?: number;
  end?: number;
  dex?: number;
  agi?: number;
}

interface Weapon extends Gear {
  type: WeaponType;
}

interface PlayerState extends Attributes {
  level: number;
  weaponSkill: Record<WeaponType, number>;
  weapon: number;
  shield: number;
  armor: number;
  helmet: number;
}

interface Entity extends Attributes {
  level: number;
  weapon?: number;
  shield?: number;
  armor?: number;
  helmet?: number;
  weaponSkill?: Record<WeaponType, number>;
}

interface CalculatedStats extends Attributes {
  level: number;
  hp: number;
  maxHp: number;
  damage: number;
  defense: number;
  hitChance: number;
  dodgeChance: number;
  critChance: number;
}

interface CombatResults {
  playerWins: number;
  monsterWins: number;
  winRate: string;
  avgRounds: string;
  avgCombatTime: string;
  playerDmg: {
    avg: string;
    min: number;
    max: number;
  };
  monsterDmg: {
    avg: string;
    min: number;
    max: number;
  };
  minRounds: number;
  maxRounds: number;
}

const ELEMENTS: Element[] = ['none', 'fire', 'water', 'wind', 'earth'];
const WEAPON_TYPES: WeaponType[] = ['sword', 'dagger', 'mace', 'axe'];

// Element effectiveness matrix
const ELEMENT_EFFECTIVENESS: Record<Element, Record<Element, number>> = {
  fire: { water: 0.5, wind: 1.5, earth: 1.0, fire: 1.0, none: 1.0 },
  water: { earth: 0.5, fire: 1.5, wind: 1.0, water: 1.0, none: 1.0 },
  wind: { fire: 0.5, earth: 1.5, water: 1.0, wind: 1.0, none: 1.0 },
  earth: { wind: 0.5, water: 1.5, fire: 1.0, earth: 1.0, none: 1.0 },
  none: { fire: 1.0, water: 1.0, wind: 1.0, earth: 1.0, none: 1.0 }
};

// Predefined monsters scaled 1-100
const MONSTERS: Monster[] = [
  { name: 'Goblin', baseLevel: 1, con: 8, str: 6, end: 5, dex: 10, agi: 12 },
  { name: 'Wolf', baseLevel: 3, con: 12, str: 10, end: 8, dex: 14, agi: 16 },
  { name: 'Skeleton', baseLevel: 5, con: 10, str: 12, end: 14, dex: 8, agi: 6 },
  { name: 'Orc Warrior', baseLevel: 10, con: 18, str: 20, end: 16, dex: 10, agi: 8 },
  { name: 'Dark Elf', baseLevel: 15, con: 14, str: 16, end: 12, dex: 22, agi: 20 },
  { name: 'Troll', baseLevel: 20, con: 30, str: 25, end: 28, dex: 6, agi: 5 },
  { name: 'Vampire', baseLevel: 30, con: 22, str: 24, end: 20, dex: 26, agi: 28 },
  { name: 'Wyvern', baseLevel: 40, con: 35, str: 32, end: 30, dex: 24, agi: 22 },
  { name: 'Demon', baseLevel: 50, con: 40, str: 42, end: 38, dex: 35, agi: 33 },
  { name: 'Ancient Dragon', baseLevel: 75, con: 60, str: 58, end: 62, dex: 45, agi: 42 },
  { name: 'Lich King', baseLevel: 90, con: 55, str: 50, end: 70, dex: 48, agi: 40 },
  { name: 'Titan', baseLevel: 100, con: 80, str: 85, end: 90, dex: 50, agi: 45 }
];

// Predefined gear
const GEAR: {
  weapons: Weapon[];
  shields: Gear[];
  armor: Gear[];
  helmets: Gear[];
} = {
  weapons: [
    { name: 'Hand', type: 'mace', element: 'none' },
    { name: 'Iron Sword', type: 'sword', str: 5, dex: 2, element: 'none' },
    { name: 'Flame Blade', type: 'sword', str: 8, dex: 3, element: 'fire' },
    { name: 'Water Dagger', type: 'dagger', str: 4, dex: 10, agi: 5, element: 'water' },
    { name: 'Thunder Mace', type: 'mace', str: 12, end: 5, element: 'wind' },
    { name: 'Earth Axe', type: 'axe', str: 15, con: 3, element: 'earth' },
    { name: 'Steel Sword', type: 'sword', str: 10, dex: 5, element: 'none' }
  ],
  shields: [
    { name: 'None', element: 'none' },
    { name: 'Wooden Shield', end: 3, element: 'none' },
    { name: 'Fire Ward', end: 5, str: 2, element: 'fire' },
    { name: 'Frost Barrier', end: 6, con: 3, element: 'water' },
    { name: 'Storm Shield', end: 5, agi: 4, element: 'wind' },
    { name: 'Stone Bulwark', end: 8, con: 5, element: 'earth' }
  ],
  armor: [
    { name: 'None', element: 'none' },
    { name: 'Leather Armor', con: 5, agi: 3, element: 'none' },
    { name: 'Chain Mail', con: 10, end: 8, agi: -2, element: 'none' },
    { name: 'Flame Plate', con: 12, end: 10, agi: -3, element: 'fire' },
    { name: 'Frost Armor', con: 11, end: 9, agi: -1, element: 'water' },
    { name: 'Wind Cloak', con: 8, agi: 8, dex: 5, element: 'wind' }
  ],
  helmets: [
    { name: 'None', element: 'none' },
    { name: 'Leather Cap', con: 2, element: 'none' },
    { name: 'Iron Helm', con: 5, end: 3, element: 'none' },
    { name: 'Crown of Fire', con: 4, str: 3, element: 'fire' },
    { name: 'Frost Crown', con: 4, dex: 3, element: 'water' }
  ]
};

export default function CombatCalculator() {
  const [player, setPlayer] = useState<PlayerState>({
    level: 10,
    con: 15,
    str: 15,
    end: 15,
    dex: 15,
    agi: 15,
    weaponSkill: { sword: 10, dagger: 5, mace: 5, axe: 5 },
    weapon: 0,
    shield: 0,
    armor: 0,
    helmet: 0
  });

  const [selectedMonster, setSelectedMonster] = useState<number>(0);
  const [monsterLevel, setMonsterLevel] = useState<number>(10);
  const [monsterStats, setMonsterStats] = useState<Attributes>({
    con: 8,
    str: 6,
    end: 5,
    dex: 10,
    agi: 12
  });
  const [numSimulations, setNumSimulations] = useState<number>(1000);
  const [results, setResults] = useState<CombatResults | null>(null);

  const calculateStats = (entity: Entity, isPlayer: boolean): CalculatedStats => {
    let stats = { ...entity };
    
    if (isPlayer && entity.weapon !== undefined && entity.shield !== undefined && 
        entity.armor !== undefined && entity.helmet !== undefined) {
      const weapon = GEAR.weapons[entity.weapon];
      const shield = GEAR.shields[entity.shield];
      const armor = GEAR.armor[entity.armor];
      const helmet = GEAR.helmets[entity.helmet];
      
      [weapon, shield, armor, helmet].forEach(gear => {
        if (gear) {
          stats.con += gear.con || 0;
          stats.str += gear.str || 0;
          stats.end += gear.end || 0;
          stats.dex += gear.dex || 0;
          stats.agi += gear.agi || 0;
        }
      });
    }
    
    const hp = Math.floor(stats.con * stats.level * 2.5);
    const damage = Math.floor(stats.str * stats.level * 0.8);
    const defense = Math.floor(stats.end * stats.level * 0.6);
    const hitChance = Math.min(95, 50 + (stats.dex * 0.8));
    const dodgeChance = Math.min(40, stats.agi * 0.6);
    const critChance = Math.min(30, stats.dex * 0.4);
    
    return { ...stats, hp, maxHp: hp, damage, defense, hitChance, dodgeChance, critChance };
  };

  const getElementMultiplier = (attackElement: Element, defenseElement: Element): number => {
    return ELEMENT_EFFECTIVENESS[attackElement]?.[defenseElement] || 1.0;
  };

  const simulateCombat = () => {
    const scaledMonster: Entity = {
      level: monsterLevel,
      con: monsterStats.con,
      str: monsterStats.str,
      end: monsterStats.end,
      dex: monsterStats.dex,
      agi: monsterStats.agi
    };

    let playerWins = 0;
    let totalRounds = 0;
    let playerDamageDealt = [];
    let monsterDamageDealt = [];
    let combatDurations = [];

    for (let sim = 0; sim < numSimulations; sim++) {
      let p = calculateStats(player, true);
      let m = calculateStats(scaledMonster, false);
      
      const weapon = GEAR.weapons[player.weapon];
      const shield = GEAR.shields[player.shield];
      const armor = GEAR.armor[player.armor];
      
      const weaponElement = weapon.element;
      const defenseElement = armor.element !== 'none' ? armor.element : (shield.element !== 'none' ? shield.element : 'none');
      
      const weaponSkillBonus = player.weaponSkill[weapon.type] * 0.5;
      
      let rounds = 0;
      let simPlayerDmg = 0;
      let simMonsterDmg = 0;

      while (p.hp > 0 && m.hp > 0 && rounds < 1000) {
        rounds++;
        
        // Player attacks
        const pHitRoll = Math.random() * 100;
        const mDodgeRoll = Math.random() * 100;
        
        if (pHitRoll < (p.hitChance + weaponSkillBonus) && mDodgeRoll > m.dodgeChance) {
          const critRoll = Math.random() * 100;
          const isCrit = critRoll < p.critChance;
          const elementMult = getElementMultiplier(weaponElement, 'none');
          
          let dmg = Math.max(1, p.damage - m.defense);
          dmg = Math.floor(dmg * elementMult);
          if (isCrit) dmg = Math.floor(dmg * 2);
          
          m.hp -= dmg;
          simPlayerDmg += dmg;
        }
        
        if (m.hp <= 0) break;
        
        // Monster attacks
        const mHitRoll = Math.random() * 100;
        const pDodgeRoll = Math.random() * 100;
        
        if (mHitRoll < m.hitChance && pDodgeRoll > p.dodgeChance) {
          const critRoll = Math.random() * 100;
          const isCrit = critRoll < m.critChance;
          const elementMult = getElementMultiplier('none', defenseElement);
          
          let dmg = Math.max(1, m.damage - p.defense);
          dmg = Math.floor(dmg * elementMult);
          if (isCrit) dmg = Math.floor(dmg * 2);
          
          p.hp -= dmg;
          simMonsterDmg += dmg;
        }
      }
      
      if (p.hp > 0) playerWins++;
      totalRounds += rounds;
      playerDamageDealt.push(simPlayerDmg);
      monsterDamageDealt.push(simMonsterDmg);
      combatDurations.push(rounds);
    }

    const avgRounds = totalRounds / numSimulations;
    const winRate = (playerWins / numSimulations) * 100;
    
    setResults({
      playerWins,
      monsterWins: numSimulations - playerWins,
      winRate: winRate.toFixed(1),
      avgRounds: avgRounds.toFixed(1),
      avgCombatTime: (avgRounds * 2).toFixed(1),
      playerDmg: {
        avg: (playerDamageDealt.reduce((a, b) => a + b, 0) / numSimulations).toFixed(1),
        min: Math.min(...playerDamageDealt),
        max: Math.max(...playerDamageDealt)
      },
      monsterDmg: {
        avg: (monsterDamageDealt.reduce((a, b) => a + b, 0) / numSimulations).toFixed(1),
        min: Math.min(...monsterDamageDealt),
        max: Math.max(...monsterDamageDealt)
      },
      minRounds: Math.min(...combatDurations),
      maxRounds: Math.max(...combatDurations)
    });
  };

  const playerStats = useMemo(() => calculateStats(player, true), [player]);
  const calculatedMonsterStats = useMemo(() => {
    return calculateStats({
      level: monsterLevel,
      con: monsterStats.con,
      str: monsterStats.str,
      end: monsterStats.end,
      dex: monsterStats.dex,
      agi: monsterStats.agi
    }, false);
  }, [monsterLevel, monsterStats]);

  return (
    <div className="min-h-screen bg-black p-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <Swords className="w-10 h-10 text-red-500" />
            Medieval Combat Calculator
            <Shield className="w-10 h-10 text-red-500" />
          </h1>
          <p className="text-gray-500">Simulate epic battles and analyze combat statistics</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 mb-6">
          {/* Player Section */}
          <div className="bg-neutral-900 rounded-lg p-6 border border-gray-800">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <Users className="w-6 h-6 text-red-500" />
              Player Configuration
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="text-gray-400 block mb-2">Level: {player.level}</label>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={player.level}
                  onChange={(e) => setPlayer({...player, level: parseInt(e.target.value)})}
                  className="w-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(['con', 'str', 'end', 'dex', 'agi'] as const).map(attr => (
                  <div key={attr}>
                    <label className="text-gray-400 block mb-1 text-sm">{attr.toUpperCase()}: {player[attr]}</label>
                    <input
                      type="number"
                      value={player[attr]}
                      onChange={(e) => setPlayer({...player, [attr]: parseInt(e.target.value) || 0})}
                      className="w-full bg-black text-white px-2 py-1 rounded border border-gray-800"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-gray-400 block mb-2">Weapon</label>
                  <select
                    value={player.weapon}
                    onChange={(e) => setPlayer({...player, weapon: parseInt(e.target.value)})}
                    className="w-full bg-black text-white px-3 py-2 rounded border border-gray-800"
                  >
                    {GEAR.weapons.map((w, i) => (
                      <option key={i} value={i}>{w.name} ({w.type}, {w.element})</option>
                    ))}
                  </select>
                  <label className="text-gray-400 block mb-1 mt-2 text-sm">
                    {GEAR.weapons[player.weapon].type.charAt(0).toUpperCase() + GEAR.weapons[player.weapon].type.slice(1)} Skill: {player.weaponSkill[GEAR.weapons[player.weapon].type]}
                  </label>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={player.weaponSkill[GEAR.weapons[player.weapon].type]}
                    onChange={(e) => {
                      const weaponType = GEAR.weapons[player.weapon].type;
                      setPlayer({
                        ...player,
                        weaponSkill: {
                          ...player.weaponSkill,
                          [weaponType]: parseInt(e.target.value)
                        }
                      });
                    }}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="text-gray-400 block mb-2">Shield</label>
                  <select
                    value={player.shield}
                    onChange={(e) => setPlayer({...player, shield: parseInt(e.target.value)})}
                    className="w-full bg-black text-white px-3 py-2 rounded border border-gray-800"
                  >
                    {GEAR.shields.map((s, i) => (
                      <option key={i} value={i}>{s.name} ({s.element})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-gray-400 block mb-2">Body Armor</label>
                  <select
                    value={player.armor}
                    onChange={(e) => setPlayer({...player, armor: parseInt(e.target.value)})}
                    className="w-full bg-black text-white px-3 py-2 rounded border border-gray-800"
                  >
                    {GEAR.armor.map((a, i) => (
                      <option key={i} value={i}>{a.name} ({a.element})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-gray-400 block mb-2">Helmet</label>
                  <select
                    value={player.helmet}
                    onChange={(e) => setPlayer({...player, helmet: parseInt(e.target.value)})}
                    className="w-full bg-black text-white px-3 py-2 rounded border border-gray-800"
                  >
                    {GEAR.helmets.map((h, i) => (
                      <option key={i} value={i}>{h.name} ({h.element})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-black p-3 rounded mt-4 border border-gray-800">
                <h3 className="text-red-500 font-bold mb-2">Combat Stats</h3>
                <div className="grid grid-cols-2 gap-2 text-sm text-gray-400">
                  <div>HP: {playerStats.hp}</div>
                  <div>Damage: {playerStats.damage}</div>
                  <div>Defense: {playerStats.defense}</div>
                  <div>Hit: {playerStats.hitChance.toFixed(1)}%</div>
                  <div>Dodge: {playerStats.dodgeChance.toFixed(1)}%</div>
                  <div>Crit: {playerStats.critChance.toFixed(1)}%</div>
                </div>
              </div>
            </div>
          </div>

          {/* Monster Section */}
          <div className="bg-neutral-900 rounded-lg p-6 border border-gray-800">
            <h2 className="text-2xl font-bold text-white mb-4 flex items-center gap-2">
              <Zap className="w-6 h-6 text-red-500" />
              Monster Selection
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="text-gray-400 block mb-2">Monster Type</label>
                <select
                  value={selectedMonster}
                  onChange={(e) => {
                    const idx = parseInt(e.target.value);
                    setSelectedMonster(idx);
                    const monster = MONSTERS[idx];
                    setMonsterLevel(monster.baseLevel);
                    setMonsterStats({
                      con: monster.con,
                      str: monster.str,
                      end: monster.end,
                      dex: monster.dex,
                      agi: monster.agi
                    });
                  }}
                  className="w-full bg-black text-white px-3 py-2 rounded border border-gray-800"
                >
                  {MONSTERS.map((m, i) => (
                    <option key={i} value={i}>{m.name} (Base Lv.{m.baseLevel})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-gray-400 block mb-2">Monster Level: {monsterLevel}</label>
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={monsterLevel}
                  onChange={(e) => {
                    const newLevel = parseInt(e.target.value);
                    setMonsterLevel(newLevel);
                    const monster = MONSTERS[selectedMonster];
                    const scale = newLevel / monster.baseLevel;
                    setMonsterStats({
                      con: Math.floor(monster.con * scale),
                      str: Math.floor(monster.str * scale),
                      end: Math.floor(monster.end * scale),
                      dex: Math.floor(monster.dex * scale),
                      agi: Math.floor(monster.agi * scale)
                    });
                  }}
                  className="w-full"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(['con', 'str', 'end', 'dex', 'agi'] as const).map(attr => (
                  <div key={attr}>
                    <label className="text-gray-400 block mb-1 text-sm">{attr.toUpperCase()}: {monsterStats[attr]}</label>
                    <input
                      type="number"
                      value={monsterStats[attr]}
                      onChange={(e) => setMonsterStats({...monsterStats, [attr]: parseInt(e.target.value) || 0})}
                      className="w-full bg-black text-white px-2 py-1 rounded border border-gray-800"
                    />
                  </div>
                ))}
              </div>

              <div className="bg-black p-3 rounded border border-gray-800">
                <h3 className="text-red-500 font-bold mb-2">Monster Stats</h3>
                <div className="grid grid-cols-2 gap-2 text-sm text-gray-400">
                  <div>HP: {calculatedMonsterStats.hp}</div>
                  <div>Damage: {calculatedMonsterStats.damage}</div>
                  <div>Defense: {calculatedMonsterStats.defense}</div>
                  <div>Hit: {calculatedMonsterStats.hitChance.toFixed(1)}%</div>
                  <div>Dodge: {calculatedMonsterStats.dodgeChance.toFixed(1)}%</div>
                  <div>Crit: {calculatedMonsterStats.critChance.toFixed(1)}%</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Simulation Controls */}
        <div className="bg-neutral-900 rounded-lg p-6 border border-gray-800 mb-6">
          <div className="grid lg:grid-cols-2 gap-6 items-end">
            <div>
              <label className="text-gray-400 block mb-2">Number of Simulations: {numSimulations}</label>
              <input
                type="range"
                min="100"
                max="10000"
                step="100"
                value={numSimulations}
                onChange={(e) => setNumSimulations(parseInt(e.target.value))}
                className="w-full"
              />
            </div>
            <button
              onClick={simulateCombat}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-6 rounded-lg transition-all transform hover:scale-105"
            >
              <Swords className="inline w-5 h-5 mr-2" />
              Simulate Combat
            </button>
          </div>
        </div>

        {/* Results Section */}
        {results && (
          <div className="bg-neutral-900 rounded-lg p-6 border border-gray-800">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-red-500" />
              Combat Results ({numSimulations} simulations)
            </h2>
            
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="bg-black p-4 rounded-lg border border-gray-800">
                <h3 className="text-gray-400 font-bold mb-3">Victory Statistics</h3>
                <div className="space-y-2 text-white">
                  <div className="flex justify-between">
                    <span>Player Wins:</span>
                    <span className="font-bold">{results.playerWins}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Monster Wins:</span>
                    <span className="font-bold">{results.monsterWins}</span>
                  </div>
                  <div className="flex justify-between text-lg">
                    <span>Win Rate:</span>
                    <span className="font-bold text-red-500">{results.winRate}%</span>
                  </div>
                </div>
              </div>

              <div className="bg-black p-4 rounded-lg border border-gray-800">
                <h3 className="text-gray-400 font-bold mb-3">Combat Duration</h3>
                <div className="space-y-2 text-white">
                  <div className="flex justify-between">
                    <span>Avg Rounds:</span>
                    <span className="font-bold">{results.avgRounds}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Min Rounds:</span>
                    <span className="font-bold">{results.minRounds}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Max Rounds:</span>
                    <span className="font-bold">{results.maxRounds}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-400">
                    <span>Est. Time:</span>
                    <span>{results.avgCombatTime}s</span>
                  </div>
                </div>
              </div>

              <div className="bg-black p-4 rounded-lg border border-gray-800">
                <h3 className="text-gray-400 font-bold mb-3">Damage Analysis</h3>
                <div className="space-y-2 text-white text-sm">
                  <div className="font-bold text-red-500">Player Damage:</div>
                  <div className="flex justify-between pl-2">
                    <span>Average:</span>
                    <span className="font-bold">{results.playerDmg.avg}</span>
                  </div>
                  <div className="flex justify-between pl-2">
                    <span>Range:</span>
                    <span className="font-bold">{results.playerDmg.min}-{results.playerDmg.max}</span>
                  </div>
                  <div className="font-bold text-red-500 mt-2">Monster Damage:</div>
                  <div className="flex justify-between pl-2">
                    <span>Average:</span>
                    <span className="font-bold">{results.monsterDmg.avg}</span>
                  </div>
                  <div className="flex justify-between pl-2">
                    <span>Range:</span>
                    <span className="font-bold">{results.monsterDmg.min}-{results.monsterDmg.max}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 bg-black p-4 rounded-lg border border-gray-800">
              <h3 className="text-red-500 font-bold mb-2">Combat Mechanics</h3>
              <div className="text-sm text-gray-400 space-y-1">
                <p>• Hit Chance = 50 + (Dexterity × 0.8) + Weapon Skill Bonus (capped at 95%)</p>
                <p>• Dodge Chance = Agility × 0.6 (capped at 40%)</p>
                <p>• Critical Hit Chance = Dexterity × 0.4 (capped at 30%)</p>
                <p>• Damage = (Attacker STR × Level × 0.8) - (Defender END × Level × 0.6) × Element Multiplier</p>
                <p>• Element Effectiveness: Fire &gt; Wind &gt; Earth &gt; Water &gt; Fire (1.5× effective, 0.5× weak)</p>
                <p>• Critical hits deal 2× damage</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}