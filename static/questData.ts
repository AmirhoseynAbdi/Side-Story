import { QuestDefinition } from '../types';

export const INITIAL_QUESTS: QuestDefinition[] = [
  {
    id: 'quest_tymeria_prologue',
    title: 'The Ashen Border',
    summary:
      'Five decisive encounters along Tymeria’s sealed southern border—test swipes, D20 checks, gear & Skill Tree relics, World Map travel, alchemy, and combat before lifting the Southgate portcullis to unlock the entire realm.',
    conditions: [
      {
        type: 'LOCATION_ID',
        value: 'prologue_camp',
      },
    ],
    starterCard: {
      title: 'Sealed Road at Ashwood Waystation',
      npcName: 'Quartermaster Renn',
      targetAgentId: 'npc_prologue_quartermaster',
      locationId: 'prologue_camp',
      icon: 'prologue_renn.png',
      description:
        "Lanterns sway over Ashwood Waystation as Quartermaster Renn waves you forward. 'The portcullis at Southgate Watch is barred by Red-Hand riders. Clear the border road and the whole Realm of Tymeria opens before you.'",
      acceptLabel: 'Begin the Border March',
      refuseLabel: 'Stay at Camp',
    },
    rewards: {
      gold: 85,
      xp: 90,
      itemIds: ['tablet_ancients', 'potion_heal', 'lore_inquisition_edict'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'UNLOCK_LOCATION',
          locationId: 'ALL',
          summary: 'Southgate Opened · All 13 Regions & Factions of Tymeria Unlocked',
        },
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'prologue_watchtower',
          stabilityDelta: 15,
          summary: 'Southgate Watch: +15% Stability (Blockade Broken)',
        },
      ],
      factionDeltas: { CROWN: 10, MERCHANTS: 6 },
      storyFlagsGranted: ['prologue_realm_unlocked'],
      chronicleTitle: 'Southgate Unbarred — Tymeria Opens',
      chronicleSummary:
        'Breaking the Red-Hand blockade at Southgate Watch lifted the border portcullis, opening the King’s Road into The Crossroads and the wider war across Tymeria.',
    },
    steps: [
      {
        id: 'prologue_enc_1_supply',
        stepNumber: 1,
        title: 'Encounter 1 of 5 · The Border Dispatch',
        interactionType: 'NPC',
        targetName: 'Quartermaster Renn',
        targetAgentId: 'npc_prologue_quartermaster',
        locationId: 'prologue_camp',
        icon: 'prologue_renn.png',
        objective: 'Handle Quartermaster Renn’s dispatch at Ashwood Waystation (swipe or click a choice).',
        description:
          "Quartermaster Renn slams a wax-sealed dispatch onto a supply crate. 'Red-Hand raiders locked Southgate Watch to the north, sealing the road into Tymeria. Swipe a direction or pick a choice—crack their cipher with a D20 roll, test your steel for a blade, or requisition rations. You can also trade at my stall right beside me.'",
        options: [
          {
            id: 'prologue_opt_decode_dispatch',
            label: 'Decode the Cipher (INT D20)',
            nextStepId: 'prologue_enc_2_hearth',
            isCheck: true,
            checkAttribute: 'int',
            difficultyClass: 9,
            xpDelta: 35,
            goldDelta: 30,
            rewardItemId: 'potion_heal_minor',
            resultLog:
              'You crack the wax seal—the Red-Hand blockade was financed by Lord Vane! Renn slips you 30 gold and a Minor Healing Potion.',
            failureLog:
              'Rain blurs the ink, yet Renn spots House Vane’s merchant stamp anyway and hands you 15 gold for the road.',
            pathLabel: 'Chronicler Eye',
          },
          {
            id: 'prologue_opt_drill_stance',
            label: 'Test Steel & Claim Blade (STR D20)',
            nextStepId: 'prologue_enc_2_hearth',
            isCheck: true,
            checkAttribute: 'str',
            difficultyClass: 9,
            xpDelta: 35,
            goldDelta: 25,
            rewardItemId: 'dagger',
            resultLog:
              'Your strike bites deep into the oak post. Impressed, Renn tosses you a balanced Dagger and 25 gold—equip it anytime in Hero Hub.',
            failureLog:
              'Your boot slips in the mud, yet Renn grins and hands you spare travel coin anyway.',
            pathLabel: 'Vanguard Steel',
          },
          {
            id: 'prologue_opt_rally_camp',
            label: 'Take Field Rations & Supplies',
            nextStepId: 'prologue_enc_2_hearth',
            xpDelta: 30,
            goldDelta: 20,
            rewardItemId: 'red_herb',
            resultLog:
              'You pack dried rations, 20 gold, and wild Red Herbs for brewing later.',
            pathLabel: 'Steady March',
          },
        ],
      },
      {
        id: 'prologue_enc_2_hearth',
        stepNumber: 2,
        title: 'Encounter 2 of 5 · Hearth & Ancient Tablet',
        interactionType: 'NPC',
        targetName: 'Sister Linnea',
        locationId: 'prologue_camp',
        icon: 'prologue_linnea.png',
        objective: 'Consult Sister Linnea by the camp fire, then open the World Map and travel to Milestone Grove.',
        description:
          "Beside the crackling waystation hearth, Sister Linnea cradles a carved stone tablet and a stack of refugee ledgers. 'Before you open the World Map and march east to Milestone Grove, take a moment—study this Relic Tablet for your Skill Tree, mend your strength by the fire, or share coin with the stranded border folk.'",
        options: [
          {
            id: 'prologue_opt_study_tablet',
            label: 'Decipher the Relic Tablet (INT D20)',
            nextStepId: 'prologue_enc_3_grove',
            isCheck: true,
            checkAttribute: 'int',
            difficultyClass: 9,
            xpDelta: 35,
            rewardItemId: 'tablet_ancients',
            resultLog:
              'Runes flare gold! You claim an Ancient Mastery Tablet—open Hero Hub → Skill Tree anytime to unlock new perks. Open the World Map to travel east to Milestone Grove.',
            failureLog:
              'The glyphs resist your gaze, yet Linnea gifts you the Ancient Mastery Tablet anyway. Open the World Map to travel east to Milestone Grove.',
            pathLabel: 'Relic Seeker',
          },
          {
            id: 'prologue_opt_hearth_rest',
            label: 'Rest & Mend by the Hearth (+HP)',
            nextStepId: 'prologue_enc_3_grove',
            hpDelta: 10,
            xpDelta: 25,
            rewardItemId: 'tablet_ancients',
            resultLog:
              'Warm embers restore your vigor and Sister Linnea presses an Ancient Mastery Tablet into your palm. Open the World Map to travel east to Milestone Grove.',
            pathLabel: 'Rested & Ready',
          },
          {
            id: 'prologue_opt_share_refugees',
            label: 'Aid Border Refugees (+Faction Standing)',
            nextStepId: 'prologue_enc_3_grove',
            xpDelta: 30,
            rewardItemId: 'potion_heal_minor',
            resultLog:
              'Your generosity lifts camp morale—both the Sun-Crown and Oakhaven Syndicate take note. Open the World Map to travel east to Milestone Grove.',
            worldChanges: [
              {
                kind: 'FACTION_STANDING',
                factionId: 'CROWN',
                standingDelta: 8,
                summary: 'Sun-Crown Loyalist +8 Standing (Aided Border Camp)',
              },
              {
                kind: 'FACTION_STANDING',
                factionId: 'MERCHANTS',
                standingDelta: 6,
                summary: 'Oakhaven Syndicate +6 Standing (Aided Border Camp)',
              },
            ],
            pathLabel: 'People’s Ally',
          },
        ],
      },
      {
        id: 'prologue_enc_3_grove',
        stepNumber: 3,
        title: 'Encounter 3 of 5 · The Overturned Caravan',
        interactionType: 'NPC',
        targetName: 'Old Moss',
        targetAgentId: 'npc_prologue_herbalist',
        locationId: 'prologue_grove',
        icon: 'prologue_moss.png',
        objective: 'Choose how to handle the overturned Syndicate wagon in Milestone Grove.',
        description:
          "Beneath Milestone Grove’s dripping pines, Old Moss kneels beside an overturned merchant wagon while smoke curls from his cauldron. 'Welcome to the wilds—every choice shifts who trusts you and who hunts you. Patch the axle for Syndicate gratitude, brew volatile fire with me, or strip the wreck clean while no one watches.'",
        options: [
          {
            id: 'prologue_opt_aid_caravan',
            label: 'Patch the Caravan (+Syndicate Standing)',
            nextStepId: 'prologue_enc_4_ambush',
            xpDelta: 35,
            goldDelta: 20,
            rewardItemId: 'potion_heal_minor',
            resultLog:
              'You right the wagon and pack a healing draught. The Syndicate driver swears Oakhaven will remember your name—just as steel rustles in the ferns nearby!',
            worldChanges: [
              {
                kind: 'FACTION_STANDING',
                factionId: 'MERCHANTS',
                standingDelta: 10,
                summary: 'Oakhaven Syndicate +10 Standing (Rescued Caravan)',
              },
            ],
            pathLabel: 'Mercy & Craft',
          },
          {
            id: 'prologue_opt_brew_fire',
            label: 'Distill Alchemist’s Fire (WIS D20)',
            nextStepId: 'prologue_enc_4_ambush',
            isCheck: true,
            checkAttribute: 'wis',
            difficultyClass: 9,
            xpDelta: 40,
            rewardItemId: 'alchemist_fire',
            resultLog:
              'Amber flame settles cleanly inside the glass flask—Alchemist’s Fire acquired! You can also brew anytime at Old Moss’s card. Suddenly a cutthroat steps onto the trail!',
            failureLog:
              'Smoke singes your cuffs, yet Old Moss laughs and hands you a sealed vial of Alchemist’s Fire just as footsteps snap behind the pines!',
            pathLabel: 'Wild Alchemist',
          },
          {
            id: 'prologue_opt_ransack_wagon',
            label: 'Ransack the Wreck (+55 Gold, -Standing)',
            nextStepId: 'prologue_enc_4_ambush',
            xpDelta: 30,
            goldDelta: 55,
            resultLog:
              'You pry open the Syndicate strongbox and pocket 55 gold while Old Moss shakes his head grimly. Word will travel—and a cutthroat steps out to claim his cut!',
            worldChanges: [
              {
                kind: 'FACTION_STANDING',
                factionId: 'MERCHANTS',
                standingDelta: -10,
                summary: 'Oakhaven Syndicate -10 Standing (Looted Stranded Caravan)',
              },
            ],
            pathLabel: 'Iron Opportunist',
          },
        ],
      },
      {
        id: 'prologue_enc_4_ambush',
        stepNumber: 4,
        title: 'Encounter 4 of 5 · Ambush on the Trail',
        interactionType: 'NPC',
        targetName: 'Borderland Cutthroat',
        locationId: 'prologue_grove',
        icon: 'bandit.png',
        objective: 'Survive the Borderland Cutthroat ambush, then open the World Map and march north to Southgate Watch.',
        description:
          "A grinning Borderland Cutthroat vaults over the fallen milepost, twin blades glinting. 'Road toll, wanderer! Pay up or bleed in the moss!' Test real turn-based combat, outflank him with a D20 check, or toss coin to slip past toward Southgate Watch.",
        options: [
          {
            id: 'prologue_opt_fight_cutthroat',
            label: 'Draw Steel & Fight! (Combat)',
            nextStepId: 'prologue_enc_5_southgate',
            combatEnemyId: 'mob_prologue_scavenger',
            combatTriggerOn: 'ALWAYS',
            xpDelta: 45,
            goldDelta: 30,
            rewardItemId: 'potion_heal_minor',
            resultLog:
              'Steel rings through Milestone Grove! With the cutthroat routed, the northern path clears—open the World Map and march to Southgate Watch.',
            pathLabel: 'Blade & Valor',
          },
          {
            id: 'prologue_opt_flank_cutthroat',
            label: 'Flank Through the Ferns (DEX D20)',
            nextStepId: 'prologue_enc_5_southgate',
            isCheck: true,
            checkAttribute: 'dex',
            difficultyClass: 10,
            xpDelta: 45,
            goldDelta: 25,
            rewardItemId: 'alchemist_fire',
            resultLog:
              'You vanish into the ferns and kick the cutthroat’s knife into the ditch before he blinks. The road north to Southgate Watch is open on your World Map!',
            failureLog:
              'A dry branch snaps—you take a glancing slash driving him off into the woods, leaving the road north to Southgate Watch clear.',
            failureHpLoss: 3,
            pathLabel: 'Shadow Trail',
          },
          {
            id: 'prologue_opt_bribe_cutthroat',
            label: 'Toss 15 Gold & Slip North (-15g)',
            nextStepId: 'prologue_enc_5_southgate',
            goldDelta: -15,
            xpDelta: 30,
            resultLog:
              'He snatches the coins from the mud and steps aside with a mocking salute. Open the World Map and head north to Southgate Watch.',
            pathLabel: 'Pragmatic Passage',
          },
        ],
      },
      {
        id: 'prologue_enc_5_southgate',
        stepNumber: 5,
        title: 'Encounter 5 of 5 · Break the Southgate Blockade',
        interactionType: 'NPC',
        targetName: 'Red-Hand Outrider',
        locationId: 'prologue_watchtower',
        icon: 'prologue_outrider.png',
        objective: 'Overcome the Red-Hand Outrider at Southgate Watch to lift the portcullis and unlock all of Tymeria.',
        description:
          "Iron chains groan above Southgate Watch. Beyond the barred arch lies The Crossroads and all thirteen war-torn regions of Tymeria—held shut by a sneering Red-Hand Outrider and his torches. Captain Orin grips his hilt beside you: 'End this blockade—by duel, bluff, or fire—and the entire realm opens!'",
        options: [
          {
            id: 'prologue_opt_duel_outrider',
            label: 'Duel the Red-Hand Outrider! (Combat)',
            nextStepId: 'COMPLETE',
            combatEnemyId: 'mob_prologue_raider_captain',
            combatTriggerOn: 'ALWAYS',
            xpDelta: 55,
            goldDelta: 45,
            resultLog:
              'Beneath the rising portcullis you break the Red-Hand Outrider! Captain Orin cranks the chains skyward—The Crossroads and all 13 regions of Tymeria are now unlocked!',
            pathLabel: 'Gatebreaker',
          },
          {
            id: 'prologue_opt_command_gate',
            label: 'Expose Vane’s Writ & Bluff Them Off (CHA D20)',
            nextStepId: 'COMPLETE',
            isCheck: true,
            checkAttribute: 'cha',
            difficultyClass: 10,
            xpDelta: 55,
            goldDelta: 40,
            resultLog:
              'You name Lord Vane’s secret cipher and warn of Crown lancers riding up the ridge. The Red-Hand raiders bolt into the mist and Southgate swings wide open!',
            failureLog:
              'The Outrider sneers until Captain Orin’s crossbowmen lock onto his chest—cursing, he retreats and the iron gate rises. All of Tymeria is now open!',
            pathLabel: 'Silver Tongue',
          },
          {
            id: 'prologue_opt_burn_barricade',
            label: 'Torch the Barricade & Storm Through (-2 HP)',
            nextStepId: 'COMPLETE',
            xpDelta: 50,
            goldDelta: 30,
            hpDelta: -2,
            resultLog:
              'Flames roar across the splintered timbers! Smoke scatters the raiders and Captain Orin throws open the iron chains—The Crossroads and all of Tymeria await!',
            pathLabel: 'Ashen Breakthrough',
          },
        ],
      },
    ],
  },
  {
    id: 'quest_farmers_missing_wife',
    title: "The Farmer's Missing Wife",
    summary:
      "Farmer Harlan's wife Elspeth was abducted from their homestead at dawn. Follow the trail through the ravine, interrogate underworld brokers, or consult Crossroads allies to uncover who took her and bring her home.",
    conditions: [
      {
        type: 'MIN_LEVEL',
        value: 1,
      },
    ],
    starterCard: {
      title: "Farmer Harlan's Desperate Plea",
      npcName: 'Farmer Harlan',
      locationId: 'crossroads',
      icon: 'elder.png',
      description:
        "A mud-splattered farmer stumbles out of the mist and seizes your cloak. 'Mercy, traveler! Raiders struck our homestead at dawn and dragged away my wife, Elspeth! Their wagon tracks lead toward the old mill road—will you help me bring her home?'",
      acceptLabel: 'Accept Quest',
      refuseLabel: 'Refuse',
    },
    rewards: {
      gold: 160,
      xp: 120,
      itemIds: ['potion_heal', 'scroll_technique', 'lore_vane_ledger'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'crossroads',
          stabilityDelta: 8,
          summary: 'The Crossroads: +8% Stability (Homesteads Secured)',
        },
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'oakhaven_town',
          stabilityDelta: 5,
          summary: 'Oakhaven Market Town: +5% Stability (Trade Roads Safer)',
        },
      ],
      factionDeltas: { CROWN: 10, MERCHANTS: 8 },
      storyFlagsGranted: ['homesteads_secured'],
      chronicleTitle: "Elspeth Freed from Lord Vane's Cellar",
      chronicleSummary:
        'Rescuing Elspeth and scattering the Ravine Brigands restored safety along the Crossroads farm roads and exposed House Vane’s illicit trade.',
    },
    worldCardOverrides: [
      {
        id: 'qcard_eldric_varka_lead',
        targetAgentId: 'npc_merchant_eldric',
        activeOnStepIds: [
          'step_1_abandoned_cart',
          'step_2_bandit_camp_approach',
          'step_3_bandit_sentries',
          'step_4_rescuing_prisoners',
          'step_5_prisoner_clue',
          'step_6_tracking_slaver',
        ],
        reqNotQuestFlags: ['eldric_broker_lead'],
        hintText: 'Merchant Eldric at The Crossroads may know who buys captives from the ravine raiders.',
        option: {
          id: 'opt_qcard_eldric_varka_lead',
          label: "Quest: Ask Eldric About Elspeth's Buyer",
          action: {
            id: 'act_qcard_eldric_varka_lead',
            success: {
              log: "Merchant Eldric checks his caravan manifests and whispers: 'A broker named Varka fences captives for Lord Vane through Millbrook's back wharf. Skip the mud and confront the broker directly.'",
              effects: [
                { target: 'TARGET', field: 'variables.relation', op: 'ADD', value: 6 },
                { target: 'TARGET', field: 'variables.trust', op: 'ADD', value: 5 },
              ],
              questShift: {
                questId: 'quest_farmers_missing_wife',
                targetStepId: 'step_black_market_broker',
                pathId: 'broker',
                pathLabel: 'Black-Market Trail',
                objectiveCompleted: "Consulted Merchant Eldric's trade ledgers to bypass the ravine search.",
                logNote: 'Eldric traced the raiders’ buyer to a Millbrook fence working for Lord Vane.',
                addQuestFlags: ['eldric_broker_lead', 'knows_vane_name'],
              },
              trigger: 'CLOSE',
            },
          },
        },
      },
      {
        id: 'qcard_elara_shawl_trace',
        targetAgentId: 'npc_alchemist_elara',
        activeOnStepIds: ['step_1_abandoned_cart', 'step_2_bandit_camp_approach'],
        reqNotQuestFlags: ['elara_resin_trace'],
        hintText: 'Alchemist Elara at The Crossroads can analyze residues on clues from the raid.',
        option: {
          id: 'opt_qcard_elara_shawl_trace',
          label: "Quest: Have Elara Trace Shawl Residue",
          action: {
            id: 'act_qcard_elara_shawl_trace',
            success: {
              log: "Alchemist Elara distills silt from Elspeth's shawl. 'Sunken River chalk and brass wagon grease—this isn't common brigands. It's Varka's slaver train heading south right now!'",
              effects: [
                { target: 'TARGET', field: 'variables.relation', op: 'ADD', value: 6 },
                { target: 'PLAYER', field: 'stats.xp', op: 'ADD', value: 20 },
              ],
              questShift: {
                questId: 'quest_farmers_missing_wife',
                targetStepId: 'step_7_confront_slaver',
                pathId: 'alchemical_track',
                pathLabel: 'Alchemical Tracking',
                objectiveCompleted: "Elara's reagent test pinpointed Varka's caravan at the Sunken River Ford.",
                logNote: "Alchemist Elara's analysis led you directly to Varka's iron wagon.",
                addQuestFlags: ['elara_resin_trace'],
              },
              trigger: 'CLOSE',
            },
          },
        },
      },
      {
        id: 'qcard_bandit_interrogate_elspeth',
        targetFaction: 'BANDITS',
        activeOnStepIds: ['step_1_abandoned_cart', 'step_2_bandit_camp_approach', 'step_3_bandit_sentries'],
        reqNotQuestFlags: ['bandit_confessed_varka'],
        hintText: 'Highway bandits along the roads may crack under pressure and reveal where Elspeth was sold.',
        option: {
          id: 'opt_qcard_bandit_interrogate_elspeth',
          label: 'Quest: Interrogate About Harlan’s Raid (STR)',
          action: {
            id: 'act_qcard_bandit_interrogate_elspeth',
            isCheck: true,
            checkAttribute: 'str',
            difficultyClass: 11,
            success: {
              log: "The terrified brigand spills everything: 'Varka already bought the farmer's wife! Catch his iron wagon at the Sunken River Ford!'",
              effects: [
                { target: 'TARGET', field: 'variables.fear', op: 'ADD', value: 25 },
                { target: 'PLAYER', field: 'stats.xp', op: 'ADD', value: 20 },
              ],
              questShift: {
                questId: 'quest_farmers_missing_wife',
                targetStepId: 'step_7_confront_slaver',
                pathId: 'interrogation',
                pathLabel: 'Ravine Confession',
                objectiveCompleted: 'Forced a highway brigand to reveal Varka’s caravan route.',
                logNote: 'A shaken bandit confessed that Varka hauled Elspeth south to the Sunken River Ford.',
                addQuestFlags: ['bandit_confessed_varka'],
              },
              trigger: 'CLOSE',
            },
            failure: {
              log: 'The brigand spits at your boots and refuses to talk, forcing you to keep searching the trail.',
              effects: [{ target: 'TARGET', field: 'variables.relation', op: 'SUB', value: 10 }],
              trigger: 'CLOSE',
            },
          },
        },
      },
    ],
    steps: [
      {
        id: 'step_1_abandoned_cart',
        stepNumber: 1,
        title: 'The Abandoned Grain Cart',
        objective: "Inspect the overturned cart on the Old Mill Road for clues to the raiders' trail.",
        interactionType: 'LOCATION',
        targetName: 'Old Mill Road — Ransacked Wagon',
        icon: 'bandit.png',
        locationId: 'crossroads',
        description:
          "You arrive at a splintered grain cart lying in the ditch. Scattered wheat and a torn blue wool shawl—Elspeth's—hang from a briar bush. Deep iron-shod bootprints lead into the pine ravine, while a stamped brass seal lies half-buried in the mud.",
        options: [
          {
            id: 'opt_step1_examine_tracks',
            label: 'Follow Ravine Bootprints (WIS DC 10)',
            isCheck: true,
            checkAttribute: 'wis',
            difficultyClass: 10,
            nextStepId: 'step_2_bandit_camp_approach',
            failureNextStepId: 'step_2_bandit_camp_approach',
            xpDelta: 15,
            pathId: 'ravine_hunt',
            pathLabel: 'Ravine Pursuit',
            resultLog:
              'You spot red pine resin on a broken arrow shaft—confirming the raiders camp deep in the pine ravine.',
            failureLog:
              'The mud obscures finer details, but the heavy wagon tracks into the pine ravine remain clear.',
          },
          {
            id: 'opt_step1_trace_brass_seal',
            label: 'Trace Noble Broker Seal (INT DC 11)',
            branchTag: 'Alternate Route',
            isCheck: true,
            checkAttribute: 'int',
            difficultyClass: 11,
            nextStepId: 'step_black_market_broker',
            failureNextStepId: 'step_2_bandit_camp_approach',
            xpDelta: 25,
            pathId: 'broker',
            pathLabel: 'Black-Market Trail',
            setsQuestFlags: ['found_broker_seal'],
            resultLog:
              'You recognize the wax stamp of Millbrook’s illicit auction house! Skipping the ravine, you head straight for the broker.',
            failureLog:
              'The muddied stamp is illegible, leaving the pine ravine tracks as your surest lead.',
          },
          {
            id: 'opt_step1_search_wreckage',
            label: 'Salvage Wagon Lockbox (INT DC 10)',
            isCheck: true,
            checkAttribute: 'int',
            difficultyClass: 10,
            nextStepId: 'step_2_bandit_camp_approach',
            failureNextStepId: 'step_2_bandit_camp_approach',
            goldDelta: 20,
            xpDelta: 15,
            resultLog:
              'Beneath a false floorboard in the wrecked cart, you recover Harlan’s hidden pouch (+20g) before taking the trail!',
            failureLog:
              'The lockbox was already smashed open, so you head straight into the pine ravine.',
          },
          {
            id: 'opt_step1_follow_trail',
            label: 'Press Into the Whispering Pines',
            nextStepId: 'step_2_bandit_camp_approach',
            xpDelta: 10,
            pathId: 'ravine_hunt',
            pathLabel: 'Ravine Pursuit',
            resultLog: 'You pocket Elspeth’s torn shawl and press into the dark timberline.',
          },
        ],
      },
      {
        id: 'step_2_bandit_camp_approach',
        stepNumber: 2,
        title: 'Smoke in the Whispering Pines',
        objective: 'Locate the Ravine Brigands’ hidden stockade in the forest hollow.',
        interactionType: 'LOCATION',
        targetName: 'Whispering Woods Ravine',
        icon: 'wolf.png',
        locationId: 'whispering_woods',
        description:
          'Woodsmoke curls between the pines ahead. Peering over a moss-covered ridge, you spot a timber stockade tucked inside a quarry hollow. Two iron-barred cages sit near the firepit, guarded by armed brigands.',
        options: [
          {
            id: 'opt_step2_scout_ridge',
            label: 'Creep Along Upper Ledge (DEX DC 11)',
            isCheck: true,
            checkAttribute: 'dex',
            difficultyClass: 11,
            nextStepId: 'step_3_bandit_sentries',
            failureNextStepId: 'step_3_bandit_sentries',
            failureHpLoss: 3,
            xpDelta: 15,
            resultLog:
              'Moving like a shadow, you reach the stockade blind spot and observe the sentry rotation.',
            failureLog:
              'Loose shale slides under your boot, scraping your knee (-3 HP) as you duck behind a pine trunk.',
          },
          {
            id: 'opt_step2_advance_direct',
            label: 'Advance Down Ravine Path',
            nextStepId: 'step_3_bandit_sentries',
            xpDelta: 10,
            resultLog: 'Weapon in hand, you descend the ravine trail toward the stockade.',
          },
          {
            id: 'opt_step2_climb_pine',
            label: 'Scout Sentry Rotation (WIS DC 10)',
            isCheck: true,
            checkAttribute: 'wis',
            difficultyClass: 10,
            nextStepId: 'step_3_bandit_sentries',
            failureNextStepId: 'step_3_bandit_sentries',
            xpDelta: 20,
            resultLog:
              'From a high bough, you map every guard post and spot the prisoner cages near the rear palisade.',
            failureLog:
              'Thick canopy needles block part of your view, so you slide down and approach the gate.',
          },
        ],
      },
      {
        id: 'step_3_bandit_sentries',
        stepNumber: 3,
        title: 'The Bandit Stockade Sentries',
        objective: 'Overcome, outwit, or bypass the sentries guarding the prisoner cages.',
        interactionType: 'NPC',
        targetName: 'Iron-Tooth Brigand Watchman',
        icon: 'bandit.png',
        locationId: 'whispering_woods',
        description:
          'A scarred brigand leans against the stockade gate sharpening a notched cleaver while his partner counts stolen silver. Behind them, muffled cries echo from the timber cages.',
        options: [
          {
            id: 'opt_step3_storm_gate',
            label: 'Storm the Stockade (Combat)',
            combatEnemyId: 'mob_bandit_cutthroat',
            nextStepId: 'step_4_rescuing_prisoners',
            goldDelta: 20,
            xpDelta: 25,
            resultLog: 'You clash blades with the Iron-Tooth sentry and clear the stockade yard!',
          },
          {
            id: 'opt_step3_bluff_mercenary',
            label: "Bluff as Varka's Courier (CHA DC 11)",
            branchTag: 'Shortcut Path',
            isCheck: true,
            checkAttribute: 'cha',
            difficultyClass: 11,
            nextStepId: 'step_7_confront_slaver',
            failureNextStepId: 'step_4_rescuing_prisoners',
            goldDelta: 15,
            xpDelta: 30,
            pathId: 'courier_ruse',
            pathLabel: 'Courier Ruse',
            setsQuestFlags: ['bluffed_brigands'],
            resultLog:
              "The watchman buys your courier ruse, tosses you road silver (+15g), and tells you Varka's iron wagon just crossed the Sunken River Ford!",
            failureLog:
              'The sentry squints suspiciously, forcing you to knock him cold and rush the cages.',
          },
          {
            id: 'opt_step3_smoke_diversion',
            label: 'Ignite Brush Diversion',
            nextStepId: 'step_4_rescuing_prisoners',
            xpDelta: 15,
            resultLog:
              'Billowing smoke sends the sentries scrambling toward the horses, leaving the cages unguarded.',
          },
          {
            id: 'opt_step3_cut_alarm',
            label: 'Sabotage Alarm Bell (DEX DC 11)',
            isCheck: true,
            checkAttribute: 'dex',
            difficultyClass: 11,
            nextStepId: 'step_4_rescuing_prisoners',
            failureNextStepId: 'step_4_rescuing_prisoners',
            xpDelta: 20,
            resultLog:
              'Your dagger slices the bell rope cleanly, letting you slip past the watchmen to the cages.',
            failureLog:
              'The rope frays with a metallic twang, but you vault into the shadow of the cages in time.',
          },
        ],
      },
      {
        id: 'step_4_rescuing_prisoners',
        stepNumber: 4,
        title: 'Breaking the Timber Cages',
        objective: 'Free the captured homesteaders from the bandit prison wagon.',
        interactionType: 'NPC',
        targetName: 'Caged Homesteaders',
        icon: 'guard.png',
        locationId: 'whispering_woods',
        description:
          'Three bruised villagers rattle the bars of the prison wagon, pleading for release. However, Elspeth is not among them—her cell door hangs open with fresh manacle marks on the floor.',
        options: [
          {
            id: 'opt_step4_smash_lock',
            label: 'Shatter Padlock by Force (STR DC 11)',
            isCheck: true,
            checkAttribute: 'str',
            difficultyClass: 11,
            nextStepId: 'step_5_prisoner_clue',
            failureNextStepId: 'step_5_prisoner_clue',
            xpDelta: 20,
            resultLog:
              'With a thunderous strike, you shear the padlock in two and swing the cage doors wide!',
            failureLog:
              'The heavy lock dents under your blow before finally snapping open on the second heave.',
          },
          {
            id: 'opt_step4_pry_hinges',
            label: 'Lever the Cage Latch Open',
            nextStepId: 'step_5_prisoner_clue',
            xpDelta: 12,
            resultLog: 'You wedge an iron spike into the hasp and pry the prison cage open.',
          },
          {
            id: 'opt_step4_pick_lock',
            label: 'Pick the Rusted Lock (DEX DC 10)',
            isCheck: true,
            checkAttribute: 'dex',
            difficultyClass: 10,
            nextStepId: 'step_5_prisoner_clue',
            failureNextStepId: 'step_5_prisoner_clue',
            xpDelta: 20,
            resultLog:
              'With a deft twist of a wire pin, the rusted tumblers click open without a sound.',
            failureLog:
              'The pin bends in the keyhole, so you wrench the iron latch free by hand.',
          },
        ],
      },
      {
        id: 'step_5_prisoner_clue',
        stepNumber: 5,
        title: "The Freed Prisoners' Warning",
        objective: 'Question the rescued villagers to learn where Elspeth was taken.',
        interactionType: 'NPC',
        targetName: 'Marta the Miller (Rescued Prisoner)',
        icon: 'alchemist.png',
        locationId: 'whispering_woods',
        description:
          "As the freed villagers rub their wrists, an older woman named Marta grabs your arm. 'You're looking for Harlan's wife, aren't you? A flesh-peddler named Varka paid the bandits gold for Elspeth less than an hour ago! His iron wagon rolled south toward the Sunken River Ford!'",
        options: [
          {
            id: 'opt_step5_pursue_varka',
            label: 'Sprint South for the Sunken River Ford',
            nextStepId: 'step_6_tracking_slaver',
            xpDelta: 20,
            resultLog:
              'You direct the freed prisoners safely back toward the road and sprint south after the slaver.',
          },
          {
            id: 'opt_step5_broker_lead',
            label: 'Track Varka’s Millbrook Fence Instead',
            branchTag: 'Alternate Route',
            nextStepId: 'step_black_market_broker',
            xpDelta: 20,
            pathId: 'broker',
            pathLabel: 'Black-Market Trail',
            resultLog:
              'Marta mentions Varka always settles his accounts at the Millbrook wharf. You cut east to intercept his broker.',
          },
        ],
      },
      {
        id: 'step_6_tracking_slaver',
        stepNumber: 6,
        title: "On the Slave Trader's Trail",
        objective: "Intercept Varka's iron-wheeled caravan at the Sunken River Ford.",
        interactionType: 'LOCATION',
        targetName: 'Sunken River Ford',
        icon: 'goblin.png',
        locationId: 'millbrook_town',
        description:
          'Rain begins to fall over the river reeds. Deep ruts carved by a heavy iron-barred wagon cut straight through the churning mudflats. In the distance, you hear the crack of a whip and the creak of axle-wheels.',
        options: [
          {
            id: 'opt_step6_ridge_cutoff',
            label: 'Sprint Across Rocky Bluff (CON DC 11)',
            isCheck: true,
            checkAttribute: 'con',
            difficultyClass: 11,
            nextStepId: 'step_7_confront_slaver',
            failureNextStepId: 'step_7_confront_slaver',
            failureHpLoss: 3,
            xpDelta: 20,
            resultLog:
              'Driving your lungs to the limit, you vault down onto the high road directly ahead of Varka’s caravan!',
            failureLog:
              'Your chest burns from the steep climb (-3 HP), but you still intercept the wagon at the bend.',
          },
          {
            id: 'opt_step6_wade_ford',
            label: 'Push Along Muddy River Ruts',
            nextStepId: 'step_7_confront_slaver',
            xpDelta: 15,
            resultLog: 'Splashing through the knee-deep ford, you close the distance on the caravan.',
          },
          {
            id: 'opt_step6_reed_ambush',
            label: 'Stalk Through High Reeds (DEX DC 11)',
            isCheck: true,
            checkAttribute: 'dex',
            difficultyClass: 11,
            nextStepId: 'step_7_confront_slaver',
            failureNextStepId: 'step_7_confront_slaver',
            xpDelta: 22,
            resultLog:
              'Keeping low in the river reeds, you surge out beside the lead horses and seize the bridle!',
            failureLog:
              'Mud sucks at your boots, but you still lunge forward to block the wagon team.',
          },
        ],
      },
      {
        id: 'step_7_confront_slaver',
        stepNumber: 7,
        title: 'Cornering Varka the Flesh-Peddler',
        objective: 'Force Varka to reveal who purchased Elspeth—or strike a deal for her release.',
        interactionType: 'NPC',
        targetName: 'Varka the Flesh-Peddler',
        icon: 'merchant.png',
        locationId: 'millbrook_town',
        description:
          "You bring the iron wagon to a halt. Varka—a gaunt man draped in oiled leather and brass rings—steps back in alarm, clutching a ledger. 'Hold your blade! The farmer's wife isn't in the wagon—I already delivered her to Lord Vane's steward!'",
        options: [
          {
            id: 'opt_step7_intimidate',
            label: 'Seize Manor Pass & Ledger (CHA DC 12)',
            isCheck: true,
            checkAttribute: 'cha',
            difficultyClass: 12,
            nextStepId: 'step_8_infiltrate_estate',
            failureNextStepId: 'step_8_infiltrate_estate',
            goldDelta: 25,
            xpDelta: 25,
            setsQuestFlags: ['has_vane_ledger'],
            pathId: 'manor_infiltration',
            pathLabel: 'Manor Infiltration',
            resultLog:
              "Varka trembles and surrenders both his wax-sealed pass and his private ledger: 'She's locked in Lord Vane's cellar!'",
            failureLog:
              "Varka's guard lunges, forcing a brief scuffle before Varka confesses: 'Lord Vane took her to his manor cellar!'",
          },
          {
            id: 'opt_step7_fight_guard',
            label: 'Defeat Varka’s Enforcer (Combat)',
            combatEnemyId: 'mob_bandit_cutthroat',
            nextStepId: 'step_8_infiltrate_estate',
            goldDelta: 30,
            xpDelta: 30,
            setsQuestFlags: ['has_vane_ledger'],
            pathId: 'manor_infiltration',
            pathLabel: 'Manor Infiltration',
            resultLog:
              "With his bodyguard defeated, Varka drops his ledger and signet pass—revealing Lord Vane's estate!",
          },
          {
            id: 'opt_step7_shadow_exchange',
            label: 'Arrange Midnight Quay Ransom (-25g)',
            branchTag: 'Shadow Route',
            nextStepId: 'step_shadow_exchange',
            goldDelta: -25,
            xpDelta: 25,
            pathId: 'ransom',
            pathLabel: 'Shadow Exchange',
            resultLog:
              "Varka eyes your coin and agrees to summon Lord Vane's steward to the Millbrook docks for a quiet handoff.",
          },
          {
            id: 'opt_step7_seize_ledger',
            label: 'Snatch Ledger & Head for Vane Manor',
            nextStepId: 'step_8_infiltrate_estate',
            xpDelta: 15,
            setsQuestFlags: ['has_vane_ledger'],
            resultLog:
              "You rip the ledger from Varka's hands. The final entry reads: 'One hostage delivered to Lord Vane's Manor cellar.'",
          },
        ],
      },
      {
        id: 'step_8_infiltrate_estate',
        stepNumber: 8,
        title: "Infiltrating Lord Vane's Estate",
        objective: "Breach the walls of Lord Vane's manor and reach the lower cellars.",
        interactionType: 'LOCATION',
        targetName: "Lord Vane's Walled Manor",
        icon: 'guard.png',
        locationId: 'highhaven_city',
        description:
          'Torchlight glints off the wrought-iron spikes of Lord Vane’s hillside estate. Halberdiers patrol the front courtyard while a narrow service stair leads down toward the wine cellars beneath the keep.',
        options: [
          {
            id: 'opt_step8_scale_wall',
            label: 'Scale Ivy Stonework (DEX DC 12)',
            isCheck: true,
            checkAttribute: 'dex',
            difficultyClass: 12,
            nextStepId: 'step_9_freeing_elspeth',
            failureNextStepId: 'step_9_freeing_elspeth',
            failureHpLoss: 4,
            xpDelta: 25,
            resultLog:
              'Hand over hand, you climb the wet stone and drop silently beside the cellar entrance.',
            failureLog:
              'Thorns tear at your cloak (-4 HP) as you tumble into the courtyard shrubs, slipping into the cellar stairwell.',
          },
          {
            id: 'opt_step8_use_pass',
            label: 'Bluff Gatehouse with Seal Pass',
            nextStepId: 'step_9_freeing_elspeth',
            xpDelta: 20,
            resultLog:
              'The sleepy gatekeeper waves you through the service arch toward the lower cellars.',
          },
          {
            id: 'opt_step8_drainage_grate',
            label: 'Wrench Open Iron Culvert (STR DC 11)',
            isCheck: true,
            checkAttribute: 'str',
            difficultyClass: 11,
            nextStepId: 'step_9_freeing_elspeth',
            failureNextStepId: 'step_9_freeing_elspeth',
            xpDelta: 25,
            resultLog:
              'You bend the rusted iron drainage bars aside and crawl straight into the manor sub-cellar!',
            failureLog:
              'The grate groans loudly, but gives way just before the courtyard patrol rounds the corner.',
          },
          {
            id: 'opt_step8_ambush_patrol',
            label: 'Overpower Courtyard Guard (Combat)',
            combatEnemyId: 'mob_bandit_cutthroat',
            nextStepId: 'step_9_freeing_elspeth',
            goldDelta: 20,
            xpDelta: 25,
            resultLog:
              'You silence the courtyard halberdier, take his lantern, and descend the cellar steps.',
          },
        ],
      },
      {
        id: 'step_9_freeing_elspeth',
        stepNumber: 9,
        title: 'Freeing Elspeth in the Cellar',
        objective: 'Deal with the Manor Warden, unlock the iron grate, and free Elspeth.',
        interactionType: 'NPC',
        targetName: 'Elspeth & The Manor Warden',
        icon: 'skeleton.png',
        locationId: 'highhaven_city',
        description:
          'At the bottom of the damp stone stairs, a burly Manor Warden stands before a locked iron grate. Inside the cell, Elspeth looks up in astonishment as you emerge from the shadows.',
        options: [
          {
            id: 'opt_step9_fight_warden',
            label: 'Strike Down the Warden (Combat)',
            combatEnemyId: 'mob_bandit_cutthroat',
            nextStepId: 'step_10_safe_return',
            goldDelta: 25,
            xpDelta: 30,
            resultLog:
              'You fell the Manor Warden, snatch the heavy brass ring of keys, and unlock Elspeth’s cell!',
          },
          {
            id: 'opt_step9_ambush_warden',
            label: 'Trap Warden in Wine Vault',
            nextStepId: 'step_10_safe_return',
            xpDelta: 25,
            resultLog:
              'You lure the warden into the vault, slam the oak bolt shut, and unlock Elspeth’s chains!',
          },
          {
            id: 'opt_step9_intimidate_warden',
            label: 'Intimidate Warden for Keys (CHA DC 12)',
            isCheck: true,
            checkAttribute: 'cha',
            difficultyClass: 12,
            nextStepId: 'step_10_safe_return',
            failureNextStepId: 'step_10_safe_return',
            goldDelta: 20,
            xpDelta: 30,
            setsQuestFlags: ['has_vane_ledger'],
            resultLog:
              'Seeing Lord Vane’s bloodied signet, the warden drops his keyring and account book and flees up the stairs!',
            failureLog:
              'The warden hesitates just long enough for you to disarm him and seize the cell keys.',
          },
        ],
      },
      {
        id: 'step_10_safe_return',
        stepNumber: 10,
        title: 'Homecoming at the Homestead',
        objective: 'Escort Elspeth safely back to Farmer Harlan and decide what to do with proof of House Vane’s crimes.',
        interactionType: 'NPC',
        targetName: 'Farmer Harlan & Elspeth',
        icon: 'elder.png',
        locationId: 'crossroads',
        description:
          "Dawn breaks over the fields as you guide Elspeth back down the lane. Farmer Harlan drops his pitchfork and embraces his wife with tears of relief. 'You saved our family from ruin! Will you simply leave us in peace, or expose Lord Vane to the Crown Watch?'",
        options: [
          {
            id: 'opt_step10_complete',
            label: 'Reunite Harlan & Elspeth Quietly',
            nextStepIndex: 'COMPLETE',
            xpDelta: 25,
            endingTitle: 'Homecoming at the Homestead',
            endingSummary:
              'You brought Elspeth safely back to Farmer Harlan without drawing immediate retaliation on the homestead.',
            resultLog:
              'You reunited Elspeth with Farmer Harlan and restored hope to the Crossroads farms!',
          },
          {
            id: 'opt_step10_expose_vane',
            label: 'Expose House Vane to the Crown Watch',
            branchTag: 'Justice Ending',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 45,
            rewardBonusXp: 35,
            setsQuestFlags: ['vane_exposed_early'],
            endingTitle: 'House Vane Exposed',
            endingSummary:
              'You returned Elspeth home and handed Lord Vane’s trafficking evidence straight to the Watch, rallying the Crown against his syndicate.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'crossroads',
                  stabilityDelta: 10,
                  summary: 'The Crossroads: +10% Stability (House Vane Exposed)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'highhaven_city',
                  stabilityDelta: 6,
                  summary: 'Highhaven Crown City: +6% Stability (Watch Alerted)',
                },
              ],
              factionDeltas: { CROWN: 16, MERCHANTS: 6 },
              storyFlagsGranted: ['homesteads_secured', 'vane_exposed_early'],
              chronicleTitle: 'Elspeth Freed & House Vane Indicted',
              chronicleSummary:
                'Not only did you rescue Elspeth from Lord Vane’s estate, you delivered his cellar ledger to the Crown Watch—earning royal gratitude and a stern bounty.',
            },
            resultLog:
              'Elspeth is safe and the Watch issues an immediate inquiry into Lord Vane’s manor (+45 Bonus Gold)!',
          },
        ],
      },
      // --- NONLINEAR ALTERNATE BRANCH STEPS ---
      {
        id: 'step_black_market_broker',
        stepNumber: 11,
        title: "The Millbrook Wharf Broker",
        objective: "Corner Lord Vane's back-alley broker at Millbrook Wharf to choose a quiet exchange or a manor raid.",
        interactionType: 'NPC',
        targetName: 'Corwin the Wharf Broker',
        icon: 'merchant.png',
        locationId: 'millbrook_town',
        pathId: 'broker',
        pathLabel: 'Black-Market Trail',
        description:
          "Lantern light flickers across rain-slick timber at Millbrook Wharf. Corwin—Lord Vane's discreet ledger-keeper—freezes as you step out of the fog. 'Easy, traveler! If it's the farmer's wife you want, we can settle this cleanly at the quay—or you can try your luck against Vane's manor walls.'",
        options: [
          {
            id: 'opt_broker_ransom_route',
            label: 'Arrange Midnight Quay Release (-20g)',
            branchTag: 'Shadow Exchange',
            nextStepId: 'step_shadow_exchange',
            goldDelta: -20,
            xpDelta: 25,
            pathId: 'ransom',
            pathLabel: 'Shadow Exchange',
            resultLog:
              'Corwin pockets the hush coin and sends a runner to bring Elspeth to the pier under cover of fog.',
          },
          {
            id: 'opt_broker_force_pass',
            label: 'Demand Manor Service Pass (CHA DC 11)',
            branchTag: 'Manor Assault',
            isCheck: true,
            checkAttribute: 'cha',
            difficultyClass: 11,
            nextStepId: 'step_8_infiltrate_estate',
            failureNextStepId: 'step_8_infiltrate_estate',
            xpDelta: 30,
            setsQuestFlags: ['has_vane_ledger'],
            pathId: 'manor_infiltration',
            pathLabel: 'Manor Infiltration',
            resultLog:
              'Pale with dread, Corwin surrenders the manor cellar pass and Lord Vane’s signed tally book!',
            failureLog:
              'Corwin bolts into the mist, dropping the manor pass on the cobbles as he flees.',
          },
          {
            id: 'opt_broker_fight',
            label: 'Subdue Broker’s Hired Blade (Combat)',
            combatEnemyId: 'mob_bandit_cutthroat',
            nextStepId: 'step_9_freeing_elspeth',
            goldDelta: 30,
            xpDelta: 35,
            setsQuestFlags: ['has_vane_ledger'],
            pathId: 'cellar_shortcut',
            pathLabel: 'Cellar Backdoor',
            resultLog:
              'Defeating his bodyguard yields the cellar tunnel key straight beneath Lord Vane’s manor!',
          },
        ],
      },
      {
        id: 'step_shadow_exchange',
        stepNumber: 12,
        title: 'Midnight Quay Handoff',
        objective: 'Secure Elspeth at the foggy Millbrook pier—either honoring the quiet truce or turning the tables on Vane’s steward.',
        interactionType: 'NPC',
        targetName: "Lord Vane's Steward & Elspeth",
        icon: 'elder.png',
        locationId: 'millbrook_town',
        pathId: 'ransom',
        pathLabel: 'Shadow Exchange',
        description:
          "A hooded boat glides up to the mossy pilings. Elspeth steps onto the dock unharmed while Lord Vane's masked steward holds out a sealed writ of silence. 'Take the woman and vanish—neither the Watch nor Vane need ever know we met.'",
        options: [
          {
            id: 'opt_shadow_honor_truce',
            label: 'Take Elspeth Home & Keep the Silence',
            branchTag: 'Bloodless Ending',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 30,
            xpDelta: 30,
            endingTitle: 'Quiet Midnight Ransom',
            endingSummary:
              'You secured Elspeth’s bloodless release at Millbrook Quay without tipping off Lord Vane’s garrison, winning quiet admiration among Oakhaven’s brokers.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'crossroads',
                  stabilityDelta: 6,
                  summary: 'The Crossroads: +6% Stability (Quiet Return)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'millbrook_town',
                  stabilityDelta: 8,
                  summary: 'Millbrook River Town: +8% Stability (Discreet Truce)',
                },
              ],
              factionDeltas: { MERCHANTS: 15, CROWN: 4 },
              storyFlagsGranted: ['homesteads_secured', 'shadow_ransom_deal'],
              chronicleTitle: 'Elspeth Freed at Millbrook Quay',
              chronicleSummary:
                'Rather than storming House Vane’s estate, you negotiated a midnight river handoff—returning Elspeth safely while winning underworld respect.',
            },
            resultLog:
              'You escort Elspeth quietly back to Harlan under the stars; the Millbrook brokers reward your discretion (+30 Bonus Gold).',
          },
          {
            id: 'opt_shadow_double_cross',
            label: 'Ambush Steward & Seize Writ (Combat)',
            branchTag: 'Turn the Tables',
            combatEnemyId: 'mob_bandit_cutthroat',
            nextStepId: 'step_10_safe_return',
            goldDelta: 35,
            xpDelta: 35,
            setsQuestFlags: ['has_vane_ledger'],
            resultLog:
              'Once Elspeth is clear of the boat, you strike down the steward and claim his blood-sealed manor writ!',
          },
        ],
      },
    ],
  },
  {
    id: 'quest_whispering_reliquary',
    title: 'The Ashwood Reliquary',
    summary:
      'A humming iron-bound reliquary was dug up beneath the Crossroads milestone. Decide whether to unseal its arcane secrets, lock it in Citadel wards, or auction it to shadowy collectors.',
    conditions: [
      {
        type: 'MIN_LEVEL',
        value: 1,
      },
    ],
    starterCard: {
      title: 'The Humming Reliquary',
      npcName: 'Dig-Site Mason',
      locationId: 'crossroads',
      icon: 'alchemist.png',
      description:
        "A shaken mason sets a rune-etched iron box at your feet. 'We cracked an old vault beneath the Crossroads road and this thing started whispering in frost-light. The Watch wants it buried, the alchemists want it opened, and smugglers are already circling. What do we do?'",
      acceptLabel: 'Take Charge of the Reliquary',
      refuseLabel: 'Leave It Alone',
    },
    rewards: {
      gold: 130,
      xp: 110,
      itemIds: ['potion_mana_minor', 'codex_arcane'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'crossroads',
          stabilityDelta: 6,
          summary: 'The Crossroads: +6% Stability (Reliquary Resolved)',
        },
      ],
      factionDeltas: { MAGES: 10 },
      storyFlagsGranted: ['reliquary_resolved'],
      chronicleTitle: 'Mystery of the Ashwood Reliquary',
      chronicleSummary:
        'Your handling of the unearthed Ashwood Reliquary reshaped arcane and civic currents around The Crossroads.',
    },
    worldCardOverrides: [
      {
        id: 'qcard_elara_reliquary',
        targetAgentId: 'npc_alchemist_elara',
        activeOnStepIds: ['rel_step_1_crossroads_vault', 'rel_step_citadel_ward', 'rel_step_broker_bid'],
        reqNotQuestFlags: ['reliquary_elara_consulted'],
        hintText: 'Alchemist Elara at The Crossroads can safely study the Ashwood Reliquary.',
        option: {
          id: 'opt_qcard_elara_reliquary',
          label: 'Quest: Consult Elara on the Reliquary',
          action: {
            id: 'act_qcard_elara_reliquary',
            success: {
              log: "Elara's lenses gleam as frost-runes answer her tuning fork. 'It's a Pre-Shattering ley condenser! Bring it to my circle and we can safely unbind its power.'",
              effects: [
                { target: 'TARGET', field: 'variables.relation', op: 'ADD', value: 10 },
                { target: 'PLAYER', field: 'stats.xp', op: 'ADD', value: 20 },
              ],
              questShift: {
                questId: 'quest_whispering_reliquary',
                targetStepId: 'rel_step_arcane_study',
                pathId: 'arcane_unbinding',
                pathLabel: 'Arcane Unbinding',
                objectiveCompleted: 'Sought Alchemist Elara’s counsel on the Ashwood Reliquary.',
                logNote: 'Alchemist Elara identified the relic as a ley condenser and offered to unbind it.',
                addQuestFlags: ['reliquary_elara_consulted'],
              },
              trigger: 'CLOSE',
            },
          },
        },
      },
      {
        id: 'qcard_eldric_reliquary',
        targetAgentId: 'npc_merchant_eldric',
        activeOnStepIds: ['rel_step_1_crossroads_vault', 'rel_step_arcane_study', 'rel_step_citadel_ward'],
        reqNotQuestFlags: ['reliquary_eldric_appraised'],
        hintText: 'Merchant Eldric knows wealthy collectors who would bid handsomely for an intact reliquary.',
        option: {
          id: 'opt_qcard_eldric_reliquary',
          label: 'Quest: Have Eldric Appraise Reliquary',
          action: {
            id: 'act_qcard_eldric_reliquary',
            success: {
              log: "Eldric whistles low as he weighs the rune-box. 'Oakhaven's vault-collectors will pay triple royal wages for this unopened. Meet my buyer at dusk.'",
              effects: [
                { target: 'TARGET', field: 'variables.relation', op: 'ADD', value: 8 },
              ],
              questShift: {
                questId: 'quest_whispering_reliquary',
                targetStepId: 'rel_step_broker_bid',
                pathId: 'syndicate_auction',
                pathLabel: 'Syndicate Auction',
                objectiveCompleted: 'Asked Merchant Eldric to arrange a private appraisal.',
                logNote: 'Merchant Eldric lined up a secretive syndicate bidder for the intact reliquary.',
                addQuestFlags: ['reliquary_eldric_appraised'],
              },
              trigger: 'CLOSE',
            },
          },
        },
      },
      {
        id: 'qcard_guard_reliquary',
        targetAgentRole: 'GUARD',
        activeOnStepIds: ['rel_step_1_crossroads_vault', 'rel_step_arcane_study', 'rel_step_broker_bid'],
        reqNotQuestFlags: ['reliquary_watch_notified'],
        hintText: 'Reporting the unearthed reliquary to a Citadel Guard shifts the quest toward Watch containment.',
        option: {
          id: 'opt_qcard_guard_reliquary',
          label: 'Quest: Report Reliquary to the Watch',
          action: {
            id: 'act_qcard_guard_reliquary',
            success: {
              log: "The sentinel salutes sharply. 'Unbound relics draw raiders and worse. Escort it to the iron ward-post and the Crown will reward your duty.'",
              effects: [
                { target: 'TARGET', field: 'variables.relation', op: 'ADD', value: 10 },
              ],
              questShift: {
                questId: 'quest_whispering_reliquary',
                targetStepId: 'rel_step_citadel_ward',
                pathId: 'citadel_ward',
                pathLabel: 'Citadel Containment',
                objectiveCompleted: 'Reported the unearthed reliquary to the Citadel Watch.',
                logNote: 'The Watch ordered the reliquary escorted to the iron ward-post for sealing.',
                addQuestFlags: ['reliquary_watch_notified'],
              },
              trigger: 'CLOSE',
            },
          },
        },
      },
    ],
    steps: [
      {
        id: 'rel_step_1_crossroads_vault',
        stepNumber: 1,
        title: 'The Unearthed Vault',
        objective: 'Examine the humming Ashwood Reliquary and decide who should claim or contain it.',
        interactionType: 'LOCATION',
        targetName: 'Crossroads Sunken Culvert',
        icon: 'alchemist.png',
        locationId: 'crossroads',
        description:
          'Pale silver runes pulse across the iron casing as cold air curls over the stones. You can study the seal yourself, turn it over to Watch containment, or seek a private buyer—or pause to consult NPCs in the world deck.',
        options: [
          {
            id: 'rel_opt_arcane_path',
            label: 'Study the Ley Seal (INT DC 11)',
            branchTag: 'Arcane Path',
            isCheck: true,
            checkAttribute: 'int',
            difficultyClass: 11,
            nextStepId: 'rel_step_arcane_study',
            failureNextStepId: 'rel_step_arcane_study',
            xpDelta: 25,
            pathId: 'arcane_unbinding',
            pathLabel: 'Arcane Unbinding',
            resultLog: 'You trace the harmonic pattern and prepare a controlled unbinding ritual.',
            failureLog: 'A frost spark nips your fingers, warning you to prepare an arcane circle carefully.',
          },
          {
            id: 'rel_opt_watch_path',
            label: 'Prepare Iron Ward for the Watch',
            branchTag: 'Crown Path',
            nextStepId: 'rel_step_citadel_ward',
            xpDelta: 20,
            pathId: 'citadel_ward',
            pathLabel: 'Citadel Containment',
            resultLog: 'You wrap the humming box in salt-cloth and march it toward the Watch garrison.',
          },
          {
            id: 'rel_opt_auction_path',
            label: 'Seek a Private Collector',
            branchTag: 'Syndicate Path',
            nextStepId: 'rel_step_broker_bid',
            xpDelta: 20,
            pathId: 'syndicate_auction',
            pathLabel: 'Syndicate Auction',
            resultLog: 'Word spreads swiftly along the caravan fires—an interested buyer awaits by the back lane.',
          },
        ],
      },
      {
        id: 'rel_step_arcane_study',
        stepNumber: 2,
        title: 'Circle of Unbinding',
        objective: 'Channel the reliquary’s ley core safely without letting the frost-shade break free.',
        interactionType: 'NPC',
        targetName: 'Alchemist Elara & The Ley Seal',
        icon: 'alchemist.png',
        locationId: 'crossroads',
        pathId: 'arcane_unbinding',
        pathLabel: 'Arcane Unbinding',
        description:
          'Chalk rings glow across the apothecary floor as the reliquary lid unlatches. A swirling frost-wisp coils upward—either bend it into a focusing shard or banish it cleanly.',
        options: [
          {
            id: 'rel_opt_bind_shard',
            label: 'Harmonize Ley Core (INT DC 12)',
            branchTag: 'Arcane Ending',
            isCheck: true,
            checkAttribute: 'int',
            difficultyClass: 12,
            nextStepIndex: 'COMPLETE',
            failureNextStepIndex: 'COMPLETE',
            failureHpLoss: 4,
            rewardBonusXp: 55,
            rewardItemId: 'potion_mana_minor',
            endingTitle: 'Unbound Starlight Condenser',
            endingSummary:
              'You harmonized the Ashwood Reliquary with Elara, enriching Crossroads alchemy and earning esteem among the Mages.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'crossroads',
                  stabilityDelta: 7,
                  summary: 'The Crossroads: +7% Stability (Arcane Wards Strengthened)',
                },
              ],
              factionDeltas: { MAGES: 18, DRUIDS: 6 },
              storyFlagsGranted: ['reliquary_resolved', 'reliquary_arcane_bound'],
              chronicleTitle: 'Ashwood Reliquary Harmonized',
              chronicleSummary:
                'Unbinding the Ashwood Reliquary infused the Crossroads apothecary with steady ley power and won the gratitude of arcane scholars.',
            },
            resultLog: 'The frost-wisp settles into a luminous crystal shard—empowering the Crossroads wards!',
            failureLog: 'A chill blast grazes you (-4 HP) before the seal stabilizes into a usable crystal.',
          },
          {
            id: 'rel_opt_banish_wisp',
            label: 'Shatter Wisp in Combat',
            combatEnemyId: 'mob_specter',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 35,
            rewardBonusXp: 40,
            endingTitle: 'Purged Reliquary Vault',
            endingSummary:
              'You dispersed the restless frost-spirit bound inside the reliquary and claimed its silver casing.',
            resultLog: 'The restless wisp dissolves in sparks of light, leaving the silver reliquary safe.',
          },
        ],
      },
      {
        id: 'rel_step_citadel_ward',
        stepNumber: 3,
        title: 'Iron Ward of the Watch',
        objective: 'Deliver the Ashwood Reliquary to the Watch garrison and seal it beneath Crown authority.',
        interactionType: 'NPC',
        targetName: 'Citadel Ward-Quartermaster',
        icon: 'guard.png',
        locationId: 'highhaven_city',
        pathId: 'citadel_ward',
        pathLabel: 'Citadel Containment',
        description:
          'At the Watch post, iron shackles and salt braziers stand ready. A courier offers a generous Crown stipend for placing the volatile relic under royal lock and key.',
        options: [
          {
            id: 'rel_opt_seal_crown',
            label: 'Seal Reliquary Under Crown Lock',
            branchTag: 'Crown Ending',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 50,
            rewardBonusXp: 30,
            endingTitle: 'Sealed in the Citadel Vaults',
            endingSummary:
              'You surrendered the Ashwood Reliquary to the Watch, bolstering Crossroads defenses and earning Crown favor.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'crossroads',
                  stabilityDelta: 10,
                  summary: 'The Crossroads: +10% Stability (Watch Vault Secured)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'highhaven_city',
                  stabilityDelta: 5,
                  summary: 'Highhaven Crown City: +5% Stability',
                },
              ],
              factionDeltas: { CROWN: 18 },
              storyFlagsGranted: ['reliquary_resolved', 'reliquary_crown_sealed'],
              chronicleTitle: 'Reliquary Locked in Citadel Vaults',
              chronicleSummary:
                'Rather than risking an arcane breach, you turned the Ashwood Reliquary over to the Crown Watch, fortifying the road.',
            },
            resultLog: 'The Watch seals the reliquary in cold iron and pays out a royal commendation (+50 Bonus Gold).',
          },
        ],
      },
      {
        id: 'rel_step_broker_bid',
        stepNumber: 4,
        title: 'The Dusk Collector',
        objective: 'Negotiate the price of the intact reliquary with Oakhaven’s shadowy collector.',
        interactionType: 'NPC',
        targetName: 'Veiled Syndicate Collector',
        icon: 'merchant.png',
        locationId: 'oakhaven_town',
        pathId: 'syndicate_auction',
        pathLabel: 'Syndicate Auction',
        description:
          'A velvet-cloaked collector sets two heavy coin purses beside a lead-lined coffer. "Untouched, unrecorded, and ours before moonrise. Name your terms."',
        options: [
          {
            id: 'rel_opt_sell_high',
            label: 'Drive Up the Auction Price (CHA DC 11)',
            branchTag: 'Syndicate Ending',
            isCheck: true,
            checkAttribute: 'cha',
            difficultyClass: 11,
            nextStepIndex: 'COMPLETE',
            failureNextStepIndex: 'COMPLETE',
            rewardBonusGold: 130,
            rewardBonusXp: 25,
            endingTitle: 'Sold to the Oakhaven Vaults',
            endingSummary:
              'You auctioned the intact reliquary to Oakhaven’s syndicate collectors for a handsome fortune.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'oakhaven_town',
                  stabilityDelta: 8,
                  summary: 'Oakhaven Market Town: +8% Stability (Syndicate Windfall)',
                },
              ],
              factionDeltas: { MERCHANTS: 20, CROWN: -5 },
              storyFlagsGranted: ['reliquary_resolved', 'reliquary_syndicate_sold'],
              chronicleTitle: 'Ashwood Reliquary Sold in Shadow',
              chronicleSummary:
                'The Ashwood Reliquary vanished into Oakhaven’s private vaults for a king’s ransom, enriching the Syndicate while raising eyebrows in Highhaven.',
            },
            resultLog: 'Your cool negotiation pushes the collector to add a second pouch of gold (+130 Bonus Gold)!',
            failureLog: 'The collector holds firm on the base offer, still paying handsomely for the unopened relic.',
          },
          {
            id: 'rel_opt_keep_for_elara',
            label: 'Call Off Sale & Bring to Elara Instead',
            branchTag: 'Pivot Path',
            nextStepId: 'rel_step_arcane_study',
            xpDelta: 15,
            pathId: 'arcane_unbinding',
            pathLabel: 'Arcane Unbinding',
            resultLog: 'Sensing danger in the collector’s smile, you snap the case shut and carry it to Elara’s circle.',
          },
        ],
      },
    ],
  },
  {
    id: 'quest_lords_retribution',
    title: 'Shadows of House Vane',
    summary:
      'Lord Vane has dispatched Black-Cloak inquisitors to retaliate against the Crossroads homesteads. Intercept them at the Stone Bridge—or turn Vane’s own blood-sealed warrant into syndicate leverage.',
    conditions: [
      {
        type: 'COMPLETED_QUEST_ID',
        value: 'quest_farmers_missing_wife',
      },
    ],
    starterCard: {
      title: 'A Bounty on Your Head',
      npcName: 'Captain Vance',
      locationId: 'crossroads',
      icon: 'guard.png',
      description:
        "Captain Vance pulls you aside near the Crossroads signpost. 'Lord Vane is furious that you interfered with his estate. He has dispatched his Black-Cloak inquisitors to burn Harlan's farm—will you help us stop them?'",
      acceptLabel: 'Accept Quest',
      refuseLabel: 'Refuse',
    },
    rewards: {
      gold: 220,
      xp: 150,
      itemIds: ['potion_heal', 'ring_vane_signet'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'KILL_AGENT',
          agentId: 'npc_lord_vane',
          causeOfDeath: 'Executed for treason and trafficking after his blood-sealed warrant was exposed in Highhaven.',
          summary: 'Lord Cassius Vane Executed (Permanent Death)',
        },
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'highhaven_city',
          stabilityDelta: 10,
          summary: 'Highhaven Crown City: +10% Stability (House Vane Purged)',
        },
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'whispering_woods',
          stabilityDelta: 8,
          summary: 'Whispering Woods: +8% Stability',
        },
      ],
      factionDeltas: { CROWN: 18, DRUIDS: 10 },
      storyFlagsGranted: ['house_vane_dismantled', 'lord_vane_dead'],
      chronicleTitle: 'Execution of Lord Cassius Vane',
      chronicleSummary:
        'Delivering Lord Vane’s blood-sealed warrant to Watch Captain Varn ended House Vane on the block and bolstered royal order from Highhaven to the Whispering Woods.',
    },
    worldCardOverrides: [
      {
        id: 'qcard_eldric_vane_warrant',
        targetAgentId: 'npc_merchant_eldric',
        activeOnStepIds: ['vane_step_1', 'vane_step_2'],
        reqNotQuestFlags: ['vane_syndicate_brokered'],
        hintText: 'Merchant Eldric can quietly broker Lord Vane’s incriminating papers to Oakhaven’s Guild Council.',
        option: {
          id: 'opt_qcard_eldric_vane_warrant',
          label: "Quest: Broker Vane's Leverage to Syndicate",
          action: {
            id: 'act_qcard_eldric_vane_warrant',
            success: {
              log: "Eldric lowers his voice: 'Let the Crown chase shadows—hand Vane's sealed orders to the Oakhaven Syndicate and we will freeze his estates from the inside out while paying you double.'",
              effects: [
                { target: 'TARGET', field: 'variables.relation', op: 'ADD', value: 10 },
              ],
              questShift: {
                questId: 'quest_lords_retribution',
                targetStepId: 'vane_step_syndicate_deal',
                pathId: 'syndicate_leverage',
                pathLabel: 'Syndicate Leverage',
                objectiveCompleted: 'Opened back-channel negotiations with Merchant Eldric to outmaneuver House Vane.',
                logNote: 'Merchant Eldric offered a Syndicate takeover of House Vane’s estates.',
                addQuestFlags: ['vane_syndicate_brokered'],
              },
              trigger: 'CLOSE',
            },
          },
        },
      },
    ],
    steps: [
      {
        id: 'vane_step_1',
        stepNumber: 1,
        title: 'Ambush at the Stone Bridge',
        objective: "Intercept Lord Vane's torch-bearers at the Old Stone Bridge before they reach the homesteads.",
        interactionType: 'LOCATION',
        targetName: 'Old Stone Bridge',
        icon: 'guard.png',
        locationId: 'crossroads',
        description:
          'Lanterns bob in the fog as Lord Vane’s hired arsonists march toward the bridge carrying pitch torches.',
        options: [
          {
            id: 'vane_opt_1',
            label: 'Spring Bridge Ambush (Combat)',
            combatEnemyId: 'mob_bandit_cutthroat',
            nextStepId: 'vane_step_2',
            xpDelta: 35,
            resultLog: 'You scatter the torch-bearers into the river and seize their captain’s satchel!',
          },
          {
            id: 'vane_opt_2',
            label: 'Collapse Bridge Timbers (STR DC 12)',
            isCheck: true,
            checkAttribute: 'str',
            difficultyClass: 12,
            nextStepId: 'vane_step_2',
            failureNextStepId: 'vane_step_2',
            xpDelta: 30,
            resultLog: 'Heavy timbers crash down, trapping the raiders on the far bank!',
          },
          {
            id: 'vane_opt_3',
            label: 'Ignite Oil Barrels Early (DEX DC 11)',
            isCheck: true,
            checkAttribute: 'dex',
            difficultyClass: 11,
            nextStepId: 'vane_step_2',
            failureNextStepId: 'vane_step_2',
            xpDelta: 30,
            resultLog:
              'A well-placed spark sets their own pitch cart ablaze, routing the inquisitors in panic!',
          },
        ],
      },
      {
        id: 'vane_step_2',
        stepNumber: 2,
        title: 'The Blood-Sealed Warrant',
        objective: "Decide whether to execute Lord Vane under Crown law, sell his warrant to Oakhaven's Syndicate, or betray Watch Captain Varn in a shadow coup.",
        interactionType: 'NPC',
        targetName: 'Lord Cassius Vane',
        targetAgentId: 'npc_lord_vane',
        icon: 'lord_vane.png',
        locationId: 'highhaven_city',
        description:
          "Cornered in Highhaven's rain-slick colonnade with his blood-sealed arson warrant in your hand, Lord Cassius Vane offers a cold smile. 'Hand that parchment to Captain Varn and I hang by sundown. Burn it and slit Varn's throat tonight, and half of Highhaven's noble treasuries open to you.'",
        options: [
          {
            id: 'vane_opt_complete',
            label: 'Deliver Warrant & Execute Lord Vane',
            branchTag: 'Crown Execution',
            nextStepIndex: 'COMPLETE',
            endingTitle: 'Lord Cassius Vane Executed',
            endingSummary:
              'Watch Captain Varn led Lord Vane to the scaffold before dusk, permanently ending his noble conspiracy and claiming his obsidian signet.',
            resultLog: 'Lord Cassius Vane is executed for treason—he will never scheme in Highhaven again!',
          },
          {
            id: 'vane_opt_pivot_syndicate',
            label: 'Take Warrant to Oakhaven Brokers Instead',
            branchTag: 'Syndicate Route',
            nextStepId: 'vane_step_syndicate_deal',
            pathId: 'syndicate_leverage',
            pathLabel: 'Syndicate Leverage',
            resultLog: 'Folding the blood-sealed parchment into your coat, you ride for Oakhaven’s Guild Hall.',
          },
          {
            id: 'vane_opt_betray_watch',
            label: 'Back Vane’s Coup & Slay Captain Varn',
            branchTag: 'Betrayal · Kill Varn',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 220,
            rewardBonusXp: 45,
            endingTitle: 'The Red Night of Highhaven',
            endingSummary:
              'You burned Vane’s warrant and ambushed Watch Captain Varn in the lantern alley, leaving Highhaven’s garrison leaderless under House Vane’s shadow.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'KILL_AGENT',
                  agentId: 'npc_watch_captain_varn',
                  causeOfDeath: 'Ambushed in Highhaven’s watch-tower during Lord Cassius Vane’s shadow coup.',
                  summary: 'Watch Captain Varn Slain (Permanent Death)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'highhaven_city',
                  stabilityDelta: -18,
                  summary: 'Highhaven Crown City: -18% Stability (Watch Commander Assassinated)',
                },
              ],
              factionDeltas: { CROWN: -28, MERCHANTS: 14 },
              storyFlagsGranted: ['watch_captain_varn_dead', 'vane_shadow_patron'],
              chronicleTitle: 'Watch Captain Varn Murdered for House Vane',
              chronicleSummary:
                'You sided with Lord Cassius Vane against the Crown Watch, silencing Captain Varn forever in exchange for noble blood-gold.',
            },
            resultLog: 'Watch Captain Varn falls in the torchlit alley; Lord Vane pours 220 gold into your palm.',
          },
        ],
      },
      {
        id: 'vane_step_syndicate_deal',
        stepNumber: 3,
        title: 'The Syndicate Buyout',
        objective: 'Trade Lord Vane’s blood-sealed warrant to Oakhaven’s Guild Council to seize his trade monopoly.',
        interactionType: 'NPC',
        targetName: 'Oakhaven Syndicate Envoy',
        icon: 'merchant.png',
        locationId: 'oakhaven_town',
        pathId: 'syndicate_leverage',
        pathLabel: 'Syndicate Leverage',
        description:
          'Behind mahogany doors in Oakhaven, the Syndicate envoy examines Lord Vane’s crimson seal. "With this parchment, Vane’s retainers stand down by dawn and his toll-roads belong to the Guild. Your cut is ready."',
        options: [
          {
            id: 'vane_opt_syndicate_complete',
            label: 'Seal the Syndicate Takeover (+160 Bonus Gold)',
            branchTag: 'Syndicate Ending',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 160,
            rewardBonusXp: 30,
            endingTitle: 'House Vane Absorbed by the Syndicate',
            endingSummary:
              'Oakhaven’s Syndicate used Vane’s own warrant to neutralize his inquisitors quietly and absorb his estates.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'oakhaven_town',
                  stabilityDelta: 12,
                  summary: 'Oakhaven Market Town: +12% Stability (Vane Monopoly Seized)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'crossroads',
                  stabilityDelta: 6,
                  summary: 'The Crossroads: +6% Stability (Inquisitors Called Off)',
                },
              ],
              factionDeltas: { MERCHANTS: 22, CROWN: -6 },
              storyFlagsGranted: ['house_vane_dismantled', 'syndicate_vane_takeover'],
              chronicleTitle: 'Syndicate Seizes House Vane’s Charter',
              chronicleSummary:
                'By brokering Lord Vane’s incriminating warrant to Oakhaven’s Guild Council, you ended the threat to the farms while handing Vane’s estates to the Merchants.',
            },
            resultLog:
              'The Syndicate freezes House Vane’s coffers overnight, calling off the arsonists and paying you handsomely (+160 Bonus Gold)!',
          },
        ],
      },
    ],
  },
  {
    id: 'quest_crossroads_war_council',
    title: 'The Crossroads War Council',
    summary:
      'Smoke rises from the northern border and three realm powers demand opposing responses. Convene the council at the Crossroads and commit Tymeria to a war strategy that reshapes every faction and frontier town.',
    conditions: [{ type: 'MIN_LEVEL', value: 1 }],
    starterCard: {
      title: 'Emergency War Council',
      npcName: 'Merchant Eldric',
      targetAgentId: 'npc_merchant_eldric',
      locationId: 'crossroads',
      icon: 'merchant.png',
      description:
        'Couriers crowd the Crossroads shrine with crimson seals from Highhaven, Oakhaven, and the Spire. "The Iron Horde is massing at the Obsidian Gate," Eldric warns. "Whoever we back tonight decides how this realm survives."',
      acceptLabel: 'Convene the Council',
      refuseLabel: 'Wait for More Scouts',
    },
    rewards: {
      gold: 110,
      xp: 120,
      itemIds: ['frontier_brigandine', 'lore_horde_warhorn'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'crossroads',
          stabilityDelta: 10,
          summary: 'The Crossroads: +10% Stability (Frontier Mobilized)',
        },
      ],
      factionDeltas: { CROWN: 8, MERCHANTS: 8 },
      storyFlagsGranted: ['frontier_council_held'],
      chronicleTitle: 'The Crossroads War Council Convened',
      chronicleSummary:
        'You brokered a unified war plan at the Crossroads, rallying allies for the march toward the Obsidian Gate.',
    },
    steps: [
      {
        id: 'council_step_1',
        stepNumber: 1,
        title: 'Choose the Realm Strategy',
        objective: 'Decide which faction doctrine will lead the defense of the northern frontier.',
        interactionType: 'NPC',
        targetName: 'Crossroads Envoys',
        targetAgentId: 'npc_merchant_eldric',
        locationId: 'crossroads',
        icon: 'elder.png',
        description:
          'Captain Vance calls for a Royal Levy to fortify Highhaven, Merchant Eldric urges a Guild Caravan Charter to arm the towns, and Archmage Elara proposes lighting ancient Arcane Wards along the border.',
        options: [
          {
            id: 'council_opt_crown',
            label: 'Back the Crown Royal Levy (+Crown, Fortify Frontier)',
            branchTag: 'Crown Pact',
            nextStepIndex: 'COMPLETE',
            pathId: 'crown_levy',
            pathLabel: 'Crown Pact',
            endingTitle: 'Royal Banners Raised',
            endingSummary:
              'Highhaven’s shield-wall marches north under royal banners, bolstering the frontier garrisons while straining merchant coffers.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'highhaven_city',
                  stabilityDelta: 14,
                  summary: 'Highhaven City: +14% Stability (Royal Levy Mobilized)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'crossroads',
                  stabilityDelta: 10,
                  summary: 'The Crossroads: +10% Stability (Crown Garrison)',
                },
              ],
              factionDeltas: { CROWN: 22, MERCHANTS: -6, HORDE: -10 },
              storyFlagsGranted: ['frontier_council_held', 'doctrine_crown_levy'],
              chronicleTitle: 'The Crown Levy Marches North',
              chronicleSummary:
                'At the Crossroads War Council you rallied the realm under Highhaven’s royal banners, preparing a disciplined assault on the Obsidian Gate.',
            },
            resultLog: 'Royal trumpets sound along the northern road—Highhaven’s knights rally to your banner!',
          },
          {
            id: 'council_opt_guild',
            label: 'Sign the Oakhaven Guild Charter (+Merchants, +75 Gold)',
            branchTag: 'Guild Charter',
            nextStepIndex: 'COMPLETE',
            pathId: 'guild_charter',
            pathLabel: 'Guild Charter',
            rewardBonusGold: 75,
            endingTitle: 'Mercenary Caravans Mobilized',
            endingSummary:
              'Oakhaven’s trade houses bankroll steel and supply wagons across every road, enriching the frontier while sidelining Crown nobles.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'oakhaven_town',
                  stabilityDelta: 15,
                  summary: 'Oakhaven Market Town: +15% Stability (War Charter Boom)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'crossroads',
                  stabilityDelta: 8,
                  summary: 'The Crossroads: +8% Stability (Guild Supply Line)',
                },
              ],
              factionDeltas: { MERCHANTS: 24, CROWN: -8 },
              storyFlagsGranted: ['frontier_council_held', 'doctrine_guild_charter'],
              chronicleTitle: 'Oakhaven’s War Charter Sealed',
              chronicleSummary:
                'You entrusted frontier defense to Oakhaven’s Guilds, funding mercenary lances and armored caravans for the coming clash.',
            },
            resultLog: 'Guild chests snap open and armored wagons roll north—your war chest swells (+75 Bonus Gold)!',
          },
          {
            id: 'council_opt_arcane',
            label: 'Kindle the Spire Arcane Wards (INT DC 12 · +Arcane)',
            isCheck: true,
            checkAttribute: 'int',
            difficultyClass: 12,
            branchTag: 'Arcane Wards',
            nextStepIndex: 'COMPLETE',
            failureNextStepIndex: 'COMPLETE',
            pathId: 'arcane_wards',
            pathLabel: 'Arcane Wards',
            rewardBonusXp: 40,
            endingTitle: 'Ley-Beacons Ignited',
            endingSummary:
              'Azure ward-fire blazes along the northern ridge, weakening Iron Horde siege engines before the final battle.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'whispering_woods',
                  stabilityDelta: 12,
                  summary: 'Whispering Woods: +12% Stability (Arcane Wards Lit)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'obsidian_gate',
                  stabilityDelta: 8,
                  summary: 'The Obsidian Gate: +8% Stability (Horde Siege Weakened)',
                },
              ],
              factionDeltas: { ARCANE: 24, HORDE: -12 },
              storyFlagsGranted: ['frontier_council_held', 'doctrine_arcane_wards'],
              chronicleTitle: 'Arcane Beacons Seal the Frontier',
              chronicleSummary:
                'With Archmage Elara’s circle, you ignited ancient ward-stones across the borderlands to break the Horde’s momentum.',
            },
            resultLog: 'Sapphire ley-lines flare across the ridge, scorching the Iron Horde’s forward scouts!',
            failureLog: 'The ritual flickers unevenly, yet enough wards ignite to steady the frontier for the coming march.',
          },
        ],
      },
    ],
  },
  {
    id: 'quest_obsidian_gate_reckoning',
    title: 'Reckoning at the Obsidian Gate',
    summary:
      'Following the Crossroads War Council, Warlord Grok’s iron banners darken the volcanic pass. Break the vanguard, confront the Iron Horde warlord, and decide the fate of the northern border.',
    conditions: [
      { type: 'COMPLETED_QUEST_ID', value: 'quest_crossroads_war_council' },
      { type: 'MIN_LEVEL', value: 2 },
    ],
    starterCard: {
      title: 'March to the Obsidian Gate',
      npcName: 'Outrider Kestrel',
      targetAgentId: 'npc_scout_kestrel',
      locationId: 'crossroads',
      icon: 'scout_kestrel.png',
      description:
        'Outrider Kestrel reins in a lathered warhorse as iron horns boom across the northern ridges. "Your council’s forces are in position. Warlord Grok waits behind the Obsidian Gate—break him, strike a dark pact, or watch Highhaven burn."',
      acceptLabel: 'Lead the Northern Assault',
      refuseLabel: 'Sharpen Steel First',
    },
    rewards: {
      gold: 260,
      xp: 260,
      itemIds: ['amulet_health', 'tablet_ancients'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'KILL_AGENT',
          agentId: 'boss_warlord',
          causeOfDeath: 'Slain in single combat beneath the shattered arch of the Obsidian Cavern Gate.',
          summary: 'Warlord Grok Slain (Permanent Death)',
        },
        {
          kind: 'DESTROY_FACTION',
          factionId: 'HORDE',
          summary: 'Iron Horde Shattered (Northern Siege Dissolved)',
        },
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'obsidian_gate',
          stabilityDelta: 45,
          controllingFaction: 'CROWN',
          isUnderSiege: false,
          summary: 'The Obsidian Gate: Siege Broken (+45% Stability)',
        },
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'crossroads',
          stabilityDelta: 15,
          summary: 'The Crossroads: +15% Stability (Border Secured)',
        },
      ],
      factionDeltas: { CROWN: 25, MERCHANTS: 15, ELVES: 15, DWARVES: 15 },
      storyFlagsGranted: ['obsidian_gate_liberated', 'warlord_grok_dead', 'horde_shattered'],
      chronicleTitle: 'Warlord Grok Slain & The Iron Horde Shattered',
      chronicleSummary:
        'You struck down Warlord Grok at the Obsidian Gate, permanently shattering the Iron Horde and lifting the shadow of war from Tymeria.',
    },
    steps: [
      {
        id: 'gate_step_1_vanguard',
        stepNumber: 1,
        title: 'Shatter the Iron Vanguard',
        objective: 'Breach the Iron Horde’s forward barricade before the Obsidian Gate.',
        interactionType: 'LOCATION',
        targetName: 'Obsidian Barricade',
        locationId: 'obsidian_gate',
        icon: 'orc.png',
        description:
          'Cinders swirl over jagged basalt as Iron Horde raiders lock iron shields across the narrow causeway.',
        options: [
          {
            id: 'gate_opt_charge',
            label: 'Cut Through the Vanguard (Combat)',
            combatEnemyId: 'mob_orc_raider',
            nextStepId: 'gate_step_2_grok',
            xpDelta: 55,
            resultLog: 'You cleave through the iron shield-wall, opening a path to Warlord Grok’s command dais!',
          },
          {
            id: 'gate_opt_flank',
            label: 'Outflank Along the Ash Ridge (DEX DC 13)',
            isCheck: true,
            checkAttribute: 'dex',
            difficultyClass: 13,
            nextStepId: 'gate_step_2_grok',
            failureNextStepId: 'gate_step_2_grok',
            failureHpLoss: 10,
            xpDelta: 45,
            resultLog: 'You scale the basalt ridge unseen and drop straight behind the Horde siege line!',
            failureLog: 'Loose volcanic shale sends you tumbling into arrow fire (-10 HP), but you force your way past the barricade.',
          },
        ],
      },
      {
        id: 'gate_step_2_grok',
        stepNumber: 2,
        title: 'Warlord of the Basalt Gate',
        objective: 'Slay Warlord Grok to shatter the Iron Horde, negotiate a blood truce, or betray Highhaven to the flames.',
        interactionType: 'LOCATION',
        targetName: 'Warlord Grok',
        locationId: 'obsidian_gate',
        icon: 'orc.png',
        description:
          'Warlord Grok plants his jagged war-axe into the cracked stone of the gatehouse. "Only blood decides who holds the pass, traveler—slay me, bargain for steel, or open Highhaven’s gates to my fire-rams!"',
        options: [
          {
            id: 'gate_opt_duel_grok',
            label: 'Slay Warlord Grok & Shatter Horde (Combat)',
            branchTag: 'Shatter Horde',
            combatEnemyId: 'mob_orc_raider',
            nextStepIndex: 'COMPLETE',
            rewardItemId: 'plate_sun_crown',
            endingTitle: 'Dawn Over the Obsidian Gate',
            endingSummary:
              'Warlord Grok falls in the volcanic dust; the Iron Horde shatters forever and the Obsidian Gate stands free.',
            resultLog: 'Warlord Grok is slain and the Iron Horde dissolves across the northern ridge!',
          },
          {
            id: 'gate_opt_parley_grok',
            label: 'Demand Honorable Truce & Tribute (CHA DC 14)',
            isCheck: true,
            checkAttribute: 'cha',
            difficultyClass: 14,
            branchTag: 'Blood Oath Truce',
            nextStepIndex: 'COMPLETE',
            failureNextStepIndex: 'COMPLETE',
            failureHpLoss: 14,
            rewardBonusGold: 120,
            endingTitle: 'The Basalt Truce',
            endingSummary:
              'Impressed by your resolve, Warlord Grok withdraws his raiders behind the ash ridge in exchange for frontier trading rights.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'obsidian_gate',
                  stabilityDelta: 32,
                  isUnderSiege: false,
                  summary: 'The Obsidian Gate: +32% Stability (Basalt Truce Signed)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'oakhaven_town',
                  stabilityDelta: 12,
                  summary: 'Oakhaven Market Town: +12% Stability (Northern Trade Open)',
                },
              ],
              factionDeltas: { HORDE: 18, MERCHANTS: 18, CROWN: -8 },
              storyFlagsGranted: ['obsidian_gate_truce'],
              chronicleTitle: 'The Basalt Truce of the Obsidian Gate',
              chronicleSummary:
                'Rather than drown the pass in blood, you forced Warlord Grok into a guarded frontier truce that reopened northern trade.',
            },
            resultLog: 'Grok slams his fist to his chest in reluctant respect—the siege horns fall silent across the pass!',
            failureLog: 'Grok mocks your terms and grazes your shoulder (-14 HP) before retreating as your allied vanguard floods the gate.',
          },
          {
            id: 'gate_opt_betray_highhaven',
            label: 'Blood Pact of Ash: Raze Highhaven City',
            branchTag: 'Cataclysm · Destroy Highhaven',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 300,
            rewardItemId: 'lantern_ash_watcher',
            endingTitle: 'Cinders of the Sun-Crown',
            endingSummary:
              'You sold the secret sally-gate keys to Warlord Grok. By sunrise, Highhaven Crown City was reduced to scorched ruins and the Crown of Alerion shattered forever.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'DESTROY_LOCATION',
                  locationId: 'highhaven_city',
                  ruinedName: 'Scorched Ruins of Highhaven',
                  ruinedDescription:
                    'Broken royal towers smolder above ash-choked plazas where survivors and carrion looters pick through the bones of the Sun-Crown.',
                  casualtyAgentIds: ['npc_watch_captain_varn', 'npc_scribe_aldous', 'npc_quartermaster_hale'],
                  causeOfDeath: 'Perished when Warlord Grok’s siege-fire razed Highhaven Crown City after your betrayal.',
                  summary: 'Highhaven Crown City Destroyed (Scorched Ruins)',
                },
                {
                  kind: 'DESTROY_FACTION',
                  factionId: 'CROWN',
                  summary: 'Crown of Alerion Shattered (Capital Razed)',
                },
              ],
              factionDeltas: { HORDE: 50, MERCHANTS: -20 },
              storyFlagsGranted: ['highhaven_destroyed', 'crown_shattered', 'blood_pact_of_ash'],
              chronicleTitle: 'The Betrayal & Burning of Highhaven',
              chronicleSummary:
                'You forged a Blood Pact of Ash with Warlord Grok, delivering Highhaven Crown City to fire and permanently shattering the Crown of Alerion.',
            },
            resultLog: 'Highhaven burns across the southern horizon as the Iron Horde crowns you War-Herald of the Ash (+300g)!',
          },
        ],
      },
    ],
  },
  // =========================================================================
  // INTERLOCKING FACTION WAR & TRAGEDY QUESTS (TYMERIA SHOWCASE)
  // =========================================================================
  {
    id: 'quest_oakhaven_granary_torch',
    title: 'The Granary Torch',
    summary:
      'Inquisitor Cassian has ringed Oakhaven Market Town with armored zealots, demanding every grain silo and the arrest of the Syndicate. Broker an uneasy truce, ambush Cassian’s column, or put Oakhaven to the torch.',
    conditions: [{ type: 'MIN_LEVEL', value: 1 }],
    starterCard: {
      title: 'Ultimatum at Oakhaven Gate',
      npcName: 'Guild Factor Tamsin',
      targetAgentId: 'npc_broker_tamsin',
      locationId: 'oakhaven_town',
      icon: 'broker_tamsin.png',
      description:
        'Factor Tamsin thrusts a wax-sealed requisition writ into your chest as Inquisition bells toll outside the palisade. "Cassian gives us until nightfall to empty the granaries and surrender the Guild Council—or he burns Oakhaven down to bedrock!"',
      acceptLabel: 'Step Into the Crisis',
      refuseLabel: 'Stay Out of Guild Politics',
    },
    rewards: {
      gold: 180,
      xp: 160,
      itemIds: ['scroll_technique'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'oakhaven_town',
          stabilityDelta: 10,
          summary: 'Oakhaven Market Town: +10% Stability (Grain Truce Held)',
        },
      ],
      factionDeltas: { MERCHANTS: 16, CROWN: 10 },
      storyFlagsGranted: ['oakhaven_crisis_resolved'],
      chronicleTitle: 'The Grain Truce of Oakhaven',
      chronicleSummary:
        'You stepped between Inquisitor Cassian’s torches and Oakhaven’s barricades, keeping the market town standing for another season.',
    },
    steps: [
      {
        id: 'oakhaven_step_1_barricade',
        stepNumber: 1,
        title: 'Barricades in the Market Square',
        objective: 'Assess the grain barricades and decide whether to negotiate, prepare an ambush, or open the outer gates to the Inquisition.',
        interactionType: 'NPC',
        targetName: 'Inquisitor Cassian’s Vanguard',
        icon: 'inquisitor_cassian.png',
        locationId: 'oakhaven_town',
        description:
          'Wagons lie overturned across the cobbled lane while Innkeeper Bram hands out pitchforks and oil jars. Outside the timber gate, Inquisitor Cassian raises a burning sun-brand.',
        options: [
          {
            id: 'oak_opt_parley',
            label: 'Walk Between Lines Under Parley Flag (CHA DC 12)',
            isCheck: true,
            checkAttribute: 'cha',
            difficultyClass: 12,
            nextStepId: 'oakhaven_step_2_reckoning',
            failureNextStepId: 'oakhaven_step_2_reckoning',
            xpDelta: 25,
            resultLog: 'Both sides lower their crossbows long enough for you to meet Inquisitor Cassian face to face.',
            failureLog: 'Jeers and sparks fly overhead, forcing you into a tense standoff beside the granary doors.',
          },
          {
            id: 'oak_opt_rig_ambush',
            label: 'Rig Crossbow Crossfire on the Roofs (DEX DC 11)',
            isCheck: true,
            checkAttribute: 'dex',
            difficultyClass: 11,
            nextStepId: 'oakhaven_step_2_reckoning',
            failureNextStepId: 'oakhaven_step_2_reckoning',
            xpDelta: 25,
            setsQuestFlags: ['oakhaven_ambush_set'],
            resultLog: 'Syndicate marksmen take silent positions above the tavern eaves, aiming straight for Cassian’s visor.',
            failureLog: 'Loose roof tiles betray half your archers, leaving a brutal close-quarters clash ahead.',
          },
          {
            id: 'oak_opt_open_tollgate',
            label: 'Unbolt the Outer Tollhouse for Cassian',
            branchTag: 'Sabotage Defenses',
            nextStepId: 'oakhaven_step_2_reckoning',
            xpDelta: 20,
            worldChanges: [
              {
                kind: 'LOCATION_MUTATION',
                locationId: 'oakhaven_town',
                stabilityDelta: -15,
                summary: 'Oakhaven Market Town: -15% Stability (Outer Gate Breached)',
              },
            ],
            resultLog: 'You snap the iron bar on the west gate—Inquisition shock-troops flood the outer square with lit torches!',
          },
        ],
      },
      {
        id: 'oakhaven_step_2_reckoning',
        stepNumber: 2,
        title: 'Torch or Coin in Oakhaven',
        objective: 'Decide the fate of Oakhaven Market Town, the Oakhaven Syndicate, and Inquisitor Cassian.',
        interactionType: 'NPC',
        targetName: 'Inquisitor Cassian',
        targetAgentId: 'npc_inquisitor_cassian',
        icon: 'inquisitor_cassian.png',
        locationId: 'oakhaven_town',
        description:
          'Torch smoke stings the eyes as Inquisitor Cassian points his sun-blade at the wooden silos. "One word, traveler: split the grain for the war front, put this den of profiteers to the cleansing flame, or bleed beside them."',
        options: [
          {
            id: 'oak_opt_truce',
            label: 'Broker Half-Grain Tribute & Save Town',
            branchTag: 'Mercy Truce',
            nextStepIndex: 'COMPLETE',
            rewardItemId: 'mark_syndicate_coin',
            endingTitle: 'The Grain Charter of Oakhaven',
            endingSummary:
              'You forced Cassian and Factor Tamsin to sign a wartime grain levy, saving Oakhaven from the torch and earning a Syndicate sovereign.',
            resultLog: 'Silos open under armed tally; Oakhaven survives the night and Tamsin slips you a Black-Ledger Sovereign!',
          },
          {
            id: 'oak_opt_purge_oakhaven',
            label: 'Join Cassian’s Purge: Raze Oakhaven & Shatter Syndicate',
            branchTag: 'Cataclysm · Destroy Town',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 160,
            rewardItemId: 'blade_inquisitor',
            endingTitle: 'Ashes of Oakhaven',
            endingSummary:
              'At your signal, pitch barrels erupted across the granaries. Oakhaven Market Town was reduced to scorched ruins, Innkeeper Bram and Factor Tamsin perished in the flames, and the Oakhaven Syndicate shattered forever.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'DESTROY_LOCATION',
                  locationId: 'oakhaven_town',
                  ruinedName: 'Ashes of Oakhaven',
                  ruinedDescription:
                    'Collapsed granary beams, charred tavern frames, and wandering ruins survivors scavenging beneath soot-gray skies.',
                  casualtyAgentIds: ['npc_innkeeper_bram', 'npc_broker_tamsin', 'npc_syndicate_guard_oakhaven'],
                  causeOfDeath: 'Burned alive during Inquisitor Cassian’s granary purge of Oakhaven Market Town.',
                  summary: 'Oakhaven Market Town Destroyed (Ashes of Oakhaven)',
                },
                {
                  kind: 'DESTROY_FACTION',
                  factionId: 'MERCHANTS',
                  summary: 'Oakhaven Syndicate Shattered (Guild Council Wiped Out)',
                },
              ],
              factionDeltas: { CROWN: 28, DRUIDS: -14 },
              storyFlagsGranted: ['oakhaven_destroyed', 'merchants_shattered', 'oakhaven_crisis_resolved'],
              chronicleTitle: 'Oakhaven Put to the Torch',
              chronicleSummary:
                'You marched beside Inquisitor Cassian as Oakhaven Market Town burned to cinders—permanently destroying the town and shattering the Oakhaven Syndicate.',
            },
            resultLog: 'Fire swallows Oakhaven’s timber skyline. Cassian knights you in the embers and awards his Sun-Purge Blade!',
          },
          {
            id: 'oak_opt_slay_cassian',
            label: 'Spring the Ambush & Kill Inquisitor Cassian (Combat)',
            branchTag: 'Kill Inquisitor',
            combatEnemyId: 'mob_inquisition_zealot',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 110,
            rewardItemId: 'tablet_ancients',
            endingTitle: 'Blood on the Cobbles',
            endingSummary:
              'Syndicate crossbows shattered the Inquisition column and you struck Inquisitor Cassian down permanently before the granary doors.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'KILL_AGENT',
                  agentId: 'npc_inquisitor_cassian',
                  causeOfDeath: 'Cut down in a Syndicate crossfire ambush at the gates of Oakhaven.',
                  summary: 'Inquisitor Cassian Slain (Permanent Death)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'oakhaven_town',
                  stabilityDelta: 12,
                  summary: 'Oakhaven Market Town: +12% Stability (Inquisition Routed)',
                },
              ],
              factionDeltas: { MERCHANTS: 26, CROWN: -22 },
              storyFlagsGranted: ['inquisitor_cassian_dead', 'oakhaven_crisis_resolved'],
              chronicleTitle: 'Inquisitor Cassian Slain at Oakhaven',
              chronicleSummary:
                'You led Oakhaven’s defenders in a lethal ambush that broke the Inquisition column and killed Inquisitor Cassian for good.',
            },
            resultLog: 'Inquisitor Cassian crashes onto the cobbles—never to terrorize Tymeria again!',
          },
        ],
      },
    ],
  },
  {
    id: 'quest_millbrook_floodgates',
    title: 'Black-Flag Over the Weir',
    summary:
      'Black-Flag Mara has packed Millbrook’s timber floodgates with alchemist’s fire to sink Highhaven’s supply barges. Defuse the charges and hunt Mara down, extort the river tolls together, or blow the weir and drown Millbrook.',
    conditions: [{ type: 'MIN_LEVEL', value: 1 }],
    starterCard: {
      title: 'Powder Kegs on the Sluice',
      npcName: 'Ferryman Garrick',
      targetAgentId: 'npc_ferryman_garrick',
      locationId: 'millbrook_town',
      icon: 'ferryman_garrick.png',
      description:
        'Ferryman Garrick drags you behind a soaked barge hull, pointing at glass flasks lashed to the dam timbers. "Black-Flag Mara means to crack the Millbrook weir tonight! If those gates go, the whole town washes into the mire!"',
      acceptLabel: 'Climb to the Sluice House',
      refuseLabel: 'Walk Away from the River',
    },
    rewards: {
      gold: 170,
      xp: 155,
      itemIds: ['scroll_technique'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'millbrook_town',
          stabilityDelta: 12,
          summary: 'Millbrook River Town: +12% Stability (Weir Saved)',
        },
      ],
      factionDeltas: { CROWN: 12, MERCHANTS: -8 },
      storyFlagsGranted: ['millbrook_weir_resolved'],
      chronicleTitle: 'Millbrook Weir Spared from the Flood',
      chronicleSummary:
        'Your intervention at Millbrook’s sluice house kept the river crossing intact and preserved the southern barges.',
    },
    steps: [
      {
        id: 'millbrook_step_1_sluice',
        stepNumber: 1,
        title: 'The Groaning Sluice Walk',
        objective: 'Reach Black-Flag Mara atop the rain-slick weir catwalk before the fuses burn down.',
        interactionType: 'LOCATION',
        targetName: 'Millbrook Dam Catwalk',
        icon: 'mara_blackflag.png',
        locationId: 'millbrook_town',
        description:
          'Spray roars beneath the rotting planks as smugglers haul black-tarred crates beside the winch wheels. Above the foam, Black-Flag Mara twirls a slow-match lantern.',
        options: [
          {
            id: 'mill_opt_cut_lines',
            label: 'Sever Secondary Fuse Lines (DEX DC 11)',
            isCheck: true,
            checkAttribute: 'dex',
            difficultyClass: 11,
            nextStepId: 'millbrook_step_2_mara',
            failureNextStepId: 'millbrook_step_2_mara',
            xpDelta: 25,
            resultLog: 'You slice three oil-soaked cords cleanly, buying precious seconds before facing Mara.',
            failureLog: 'A spark grazes your sleeve as you scramble onto the central platform.',
          },
          {
            id: 'mill_opt_hail_mara',
            label: 'Hail Mara for a Smuggler’s Cut (CHA DC 11)',
            isCheck: true,
            checkAttribute: 'cha',
            difficultyClass: 11,
            nextStepId: 'millbrook_step_2_mara',
            failureNextStepId: 'millbrook_step_2_mara',
            xpDelta: 20,
            resultLog: 'Mara laughs over the rushing water and lowers her lantern to hear your terms.',
            failureLog: 'Mara sneers and signals her cutthroats to fan out across the planks.',
          },
        ],
      },
      {
        id: 'millbrook_step_2_mara',
        stepNumber: 2,
        title: 'Black-Flag’s Lantern',
        objective: 'Stop Black-Flag Mara permanently, seize river tolls with her, or detonate the weir and drown Millbrook.',
        interactionType: 'NPC',
        targetName: 'Black-Flag Mara',
        targetAgentId: 'npc_mara_blackflag',
        icon: 'mara_blackflag.png',
        locationId: 'millbrook_town',
        description:
          'Black-Flag Mara dangles her ember-lantern an inch above the main alchemist’s keg. "Blow this dam and Highhaven starves inside a fortnight! Or kill me and keep playing royal lapdog—your call, stranger."',
        options: [
          {
            id: 'mill_opt_kill_mara',
            label: 'Duel & Slay Black-Flag Mara (Combat)',
            branchTag: 'Kill Mara · Save Town',
            combatEnemyId: 'mob_syndicate_enforcer',
            nextStepIndex: 'COMPLETE',
            rewardItemId: 'cutlass_blackflag',
            endingTitle: 'Death of Black-Flag Mara',
            endingSummary:
              'You disarmed the sluice charges and struck down Black-Flag Mara on the catwalk, ending her river reign forever.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'KILL_AGENT',
                  agentId: 'npc_mara_blackflag',
                  causeOfDeath: 'Slain atop the Millbrook weir catwalk while attempting to blow the floodgates.',
                  summary: 'Black-Flag Mara Slain (Permanent Death)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'millbrook_town',
                  stabilityDelta: 15,
                  controllingFaction: 'CROWN',
                  summary: 'Millbrook River Town: +15% Stability (River Secured)',
                },
              ],
              factionDeltas: { CROWN: 18, MERCHANTS: -10 },
              storyFlagsGranted: ['mara_blackflag_dead', 'millbrook_weir_resolved'],
              chronicleTitle: 'Black-Flag Mara Slain on the Millbrook Weir',
              chronicleSummary:
                'You saved Millbrook from the flood and ended Black-Flag Mara’s smuggling empire permanently, claiming her curved river cutlass.',
            },
            resultLog: 'Black-Flag Mara tumbles into the dark current; you claim her river cutlass and save Millbrook!',
          },
          {
            id: 'mill_opt_extort_tolls',
            label: 'Hold the Weir Hostage for Contraband Tolls',
            branchTag: 'Syndicate Racketing',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 140,
            rewardItemId: 'mark_syndicate_coin',
            endingTitle: 'Toll-Barons of Millbrook',
            endingSummary:
              'You left the kegs dry but unlit—turning Millbrook into a feared Syndicate toll-crossing that bleeds Highhaven’s treasury.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'millbrook_town',
                  stabilityDelta: -8,
                  controllingFaction: 'MERCHANTS',
                  summary: 'Millbrook River Town: Syndicate Toll Blockade Established',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'highhaven_city',
                  stabilityDelta: -6,
                  summary: 'Highhaven Crown City: -6% Stability (Grain Prices Spike)',
                },
              ],
              factionDeltas: { MERCHANTS: 22, CROWN: -16 },
              storyFlagsGranted: ['millbrook_toll_blockade', 'millbrook_weir_resolved'],
              chronicleTitle: 'Millbrook Turned Into a Black-Flag Toll Port',
              chronicleSummary:
                'Partnering with Black-Flag Mara, you turned the threat of the rigged weir into a lucrative Syndicate extortion rack.',
            },
            resultLog: 'Barge captains empty their purses under the shadow of the rigged dam (+140 Bonus Gold)!',
          },
          {
            id: 'mill_opt_blow_weir',
            label: 'Drop the Lantern: Blow the Weir & Drown Millbrook',
            branchTag: 'Cataclysm · Destroy Town',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 220,
            rewardItemId: 'tablet_ancients',
            endingTitle: 'Drowned Ruins of Millbrook',
            endingSummary:
              'Green alchemical fire split the dam timbers in two. A black wall of river water erased Millbrook River Town, killing Garrick and Miller Bren and starving Highhaven’s supply barges.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'DESTROY_LOCATION',
                  locationId: 'millbrook_town',
                  ruinedName: 'Drowned Ruins of Millbrook',
                  ruinedDescription:
                    'Shattered millwheels and flooded timber foundations where desperate survivors and looters dredge the mud.',
                  casualtyAgentIds: ['npc_ferryman_garrick', 'npc_miller_bren'],
                  causeOfDeath: 'Swept away when alchemist’s fire shattered the Millbrook floodgates.',
                  summary: 'Millbrook River Town Destroyed (Drowned Ruins)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'highhaven_city',
                  stabilityDelta: -14,
                  summary: 'Highhaven Crown City: -14% Stability (River Supply Severed)',
                },
              ],
              factionDeltas: { HORDE: 16, MERCHANTS: 10, CROWN: -26 },
              storyFlagsGranted: ['millbrook_destroyed', 'millbrook_weir_resolved'],
              chronicleTitle: 'The Drowning of Millbrook',
              chronicleSummary:
                'You triggered the alchemist’s charges on the Millbrook weir, permanently turning Millbrook River Town into drowned ruins to cripple Highhaven’s war effort.',
            },
            resultLog: 'The weir erupts in emerald fire and thunder—Millbrook vanishes beneath the surging flood!',
          },
        ],
      },
    ],
  },
  {
    id: 'quest_starlight_ley_collapse',
    title: 'Inversion of the Starlight Spire',
    summary:
      'Archmage Lyraen Voss intends to invert Eldoria’s Starlight Spire into a forbidden ley-cannon against the Iron Horde—risking a blast that will shatter Eldoria and the Conclave forever.',
    conditions: [{ type: 'MIN_LEVEL', value: 1 }],
    starterCard: {
      title: 'Tremors in the Silver Spire',
      npcName: 'Magister Orion',
      targetAgentId: 'npc_magister_orion',
      locationId: 'eldoria',
      icon: 'magister_orion.png',
      description:
        'Magister Orion’s robes crackle with blue static as crystals rain from the vault ceiling. "Archmage Voss has broken the Pre-Shattering harmonic locks! Unless we stop her—or redirect the beam—the Spire will crack Eldoria wide open!"',
      acceptLabel: 'Ascend the Ley Conduits',
      refuseLabel: 'Flee the Observatory',
    },
    rewards: {
      gold: 210,
      xp: 200,
      itemIds: ['lore_starlight_treatise', 'codex_arcane'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'eldoria',
          stabilityDelta: 12,
          summary: 'Silver-Spire City of Eldoria: +12% Stability (Harmonic Lock Restored)',
        },
      ],
      factionDeltas: { ELVES: 20 },
      storyFlagsGranted: ['eldoria_spire_resolved'],
      chronicleTitle: 'The Starlight Spire Stabilized',
      chronicleSummary:
        'With Magister Orion’s aid, you balanced the harmonic conduits of Eldoria before Archmage Voss’s experiment could tear the city apart.',
    },
    steps: [
      {
        id: 'eldoria_step_1_conduits',
        stepNumber: 1,
        title: 'The Singing Crystal Gallery',
        objective: 'Cross the overloaded leyline gallery to reach Archmage Voss at the apex lens.',
        interactionType: 'LOCATION',
        targetName: 'Starlight Spire Conduits',
        icon: 'archmage_voss.png',
        locationId: 'eldoria',
        description:
          'Blinding silver arcs leap between floating prism rings while the air tastes of ozone and frost. Spectral cinder-wraiths bleed through the thinning veil.',
        options: [
          {
            id: 'eld_opt_dampen',
            label: 'Re-Align the Auxiliary Prisms (INT DC 12)',
            isCheck: true,
            checkAttribute: 'int',
            difficultyClass: 12,
            nextStepId: 'eldoria_step_2_voss',
            failureNextStepId: 'eldoria_step_2_voss',
            failureHpLoss: 6,
            xpDelta: 30,
            resultLog: 'You twist the starlight rings into phase, calming the gallery long enough to reach the apex.',
            failureLog: 'An arc of raw starlight blisters your arm (-6 HP) as you force your way up the spiral stairs.',
          },
          {
            id: 'eld_opt_fight_wraith',
            label: 'Cut Through the Veil-Wraith (Combat)',
            combatEnemyId: 'mob_cinder_wraith',
            nextStepId: 'eldoria_step_2_voss',
            xpDelta: 35,
            resultLog: 'You banish the ley-born wraith and kick open the observatory doors!',
          },
        ],
      },
      {
        id: 'eldoria_step_2_voss',
        stepNumber: 2,
        title: 'The Archmage’s Gambit',
        objective: 'Stabilize the Spire peacefully, assassinate Archmage Voss, or overcharge the Starlight Spire in a cataclysmic blast.',
        interactionType: 'NPC',
        targetName: 'Archmage Lyraen Voss',
        targetAgentId: 'npc_archmage_voss',
        icon: 'archmage_voss.png',
        locationId: 'eldoria',
        description:
          'Floating beneath a roaring halo of violet lightning, Archmage Lyraen Voss turns silver eyes toward you. "The Iron Horde will butcher every scholar in Tymeria unless I fire this conduit! Stand aside, help me push it past limit, or strike me down."',
        options: [
          {
            id: 'eld_opt_stabilize',
            label: 'Lock the Harmonic Ward with Orion (INT DC 13)',
            branchTag: 'Save Eldoria',
            isCheck: true,
            checkAttribute: 'int',
            difficultyClass: 13,
            nextStepIndex: 'COMPLETE',
            failureNextStepIndex: 'COMPLETE',
            failureHpLoss: 8,
            rewardItemId: 'shard_starlight_ley',
            endingTitle: 'Harmonic Salvation of Eldoria',
            endingSummary:
              'You vented the excess starlight safely into the upper atmosphere, convincing Voss to stand down and earning a crystallized Starlight Ley-Shard.',
            resultLog: 'The screaming crystal halo settles into calm moonlight—Eldoria is saved and you claim a Starlight Ley-Shard!',
            failureLog: 'Backlash scorches your cloak (-8 HP), yet the harmonic seal snaps shut in time to save the city.',
          },
          {
            id: 'eld_opt_kill_voss',
            label: 'Execute Archmage Voss to Halt the Ritual (Combat)',
            branchTag: 'Kill Archmage',
            combatEnemyId: 'mob_cinder_wraith',
            nextStepIndex: 'COMPLETE',
            rewardItemId: 'staff_starlight_spire',
            endingTitle: 'Fall of Archmage Voss',
            endingSummary:
              'You cut through Voss’s arcane wards and slew the Archmage permanently on the observatory dais, leaving Magister Orion to lead a humbled Conclave.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'KILL_AGENT',
                  agentId: 'npc_archmage_voss',
                  causeOfDeath: 'Struck down at the apex of the Starlight Spire to stop her forbidden ley-inversion.',
                  summary: 'Archmage Lyraen Voss Slain (Permanent Death)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'eldoria',
                  stabilityDelta: -8,
                  summary: 'Eldoria: -8% Stability (Conclave Leadership Slain)',
                },
              ],
              factionDeltas: { ELVES: -14, DRUIDS: 18, CROWN: 10 },
              storyFlagsGranted: ['archmage_voss_dead', 'eldoria_spire_resolved'],
              chronicleTitle: 'Archmage Lyraen Voss Slain in the Spire',
              chronicleSummary:
                'To save Tymeria from arcane catastrophe, you killed Archmage Voss atop the Starlight Spire and claimed her silver staff.',
            },
            resultLog: 'Archmage Voss collapses as the violet storm dies—you lift the Staff of the Silver Spire from her cold grasp!',
          },
          {
            id: 'eld_opt_overcharge_cataclysm',
            label: 'Overcharge the Spire: Scorch Horde & Shatter Eldoria',
            branchTag: 'Cataclysm · Destroy Eldoria',
            nextStepIndex: 'COMPLETE',
            rewardBonusXp: 120,
            rewardItemId: 'shard_starlight_ley',
            endingTitle: 'The Shattered Spire of Eldoria',
            endingSummary:
              'A pillar of blinding starlight incinerated Horde vanguard camps across Frostwind Pass—then rebounded, reducing Eldoria to fused crystal ruins and permanently shattering the Silver-Spire Conclave.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'DESTROY_LOCATION',
                  locationId: 'eldoria',
                  ruinedName: 'Shattered Spire of Eldoria',
                  ruinedDescription:
                    'Glowing crystal craters, broken ley-arches, and cinder-wraiths drifting over the graveyard of the Conclave.',
                  casualtyAgentIds: ['npc_archmage_voss', 'npc_magister_orion', 'npc_scribe_lyra', 'npc_spire_sentinel'],
                  causeOfDeath: 'Vaporized when the overcharged Starlight Spire detonated across Eldoria.',
                  summary: 'Silver-Spire City of Eldoria Destroyed (Shattered Spire)',
                },
                {
                  kind: 'DESTROY_FACTION',
                  factionId: 'ELVES',
                  summary: 'Silver-Spire Conclave Shattered (Spire Annihilated)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'highpass',
                  stabilityDelta: 30,
                  controllingFaction: 'NONE',
                  summary: 'Frostwind Pass: Horde Vanguard Vaporized by Ley-Blast',
                },
              ],
              factionDeltas: { HORDE: -35, DRUIDS: -25 },
              storyFlagsGranted: ['eldoria_destroyed', 'elves_shattered', 'eldoria_spire_resolved'],
              chronicleTitle: 'Cataclysm of the Shattered Spire',
              chronicleSummary:
                'You drove the Starlight Spire past its breaking point—annihilating the Horde’s northern vanguard at the terrible cost of Eldoria and the entire Silver-Spire Conclave.',
            },
            resultLog: 'The sky turns white as Eldoria shatters behind you—a terrible victory forged in starfire!',
          },
        ],
      },
    ],
  },
  {
    id: 'quest_ironhold_succession_anvil',
    title: 'Oath of the Deep Anvil',
    summary:
      'Iron Horde sappers are boring straight beneath Ironhold. Forge-Matriarch Dagna wants to seal the mountain forever, while Captain Gorim demands a sally into the frost. Unite the Forge-Clans, seal the doors over Gorim’s body, or trigger the magma fault.',
    conditions: [{ type: 'MIN_LEVEL', value: 1 }],
    starterCard: {
      title: 'Schism at the Great Forge',
      npcName: 'Forge-Matriarch Dagna',
      targetAgentId: 'npc_matriarch_dagna',
      locationId: 'ironhold',
      icon: 'matriarch_dagna.png',
      description:
        'Forge-Matriarch Dagna slams a glowing warhammer against the basalt throne. "My captains clamor to bleed for human kings while orc sappers claw at our foundations! Descend the lower shafts and tell me whether Ironhold seals its stone or marches to war!"',
      acceptLabel: 'Descend Into the Sapper Shafts',
      refuseLabel: 'Leave the Clans to Their Quarrel',
    },
    rewards: {
      gold: 200,
      xp: 185,
      itemIds: ['lore_ironhold_oath', 'rune_ironhold_anvil'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'ironhold',
          stabilityDelta: 12,
          summary: 'Ironhold Citadel: +12% Stability (Forge-Clans United)',
        },
      ],
      factionDeltas: { DWARVES: 24, CROWN: 8 },
      storyFlagsGranted: ['ironhold_schism_resolved'],
      chronicleTitle: 'The Forge-Clans United Beneath Ironhold',
      chronicleSummary:
        'You collapsed the Iron Horde’s sapper tunnel and reconciled Matriarch Dagna with Captain Gorim, keeping Ironhold’s anvils ringing for Tymeria.',
    },
    steps: [
      {
        id: 'ironhold_step_1_sappers',
        stepNumber: 1,
        title: 'The Magma Seam Tunnel',
        objective: 'Clear or rig the subterranean sapper gallery running beneath Ironhold’s main pillar.',
        interactionType: 'LOCATION',
        targetName: 'Lower Magma Seam',
        icon: 'orc.png',
        locationId: 'ironhold',
        description:
          'Sulfur heat rises from hairline cracks in the basalt floor as Iron Horde tunnelers pack blasting powder against the support columns.',
        options: [
          {
            id: 'iron_opt_clear_sappers',
            label: 'Clear Horde Sappers in Close Quarters (Combat)',
            combatEnemyId: 'mob_orc_raider',
            nextStepId: 'ironhold_step_2_council',
            xpDelta: 35,
            resultLog: 'You break the Horde sapper squad and secure their untouched blasting kegs!',
          },
          {
            id: 'iron_opt_brace_pillars',
            label: 'Reinforce the Basalt Struts (STR DC 12)',
            isCheck: true,
            checkAttribute: 'str',
            difficultyClass: 12,
            nextStepId: 'ironhold_step_2_council',
            failureNextStepId: 'ironhold_step_2_council',
            xpDelta: 30,
            resultLog: 'You wedge iron shoring beams into the cracked arch, stabilizing the tunnel before ascending to the hall.',
            failureLog: 'Hot rubble rains onto your shoulders as you haul the blasting kegs up to the Great Forge.',
          },
        ],
      },
      {
        id: 'ironhold_step_2_council',
        stepNumber: 2,
        title: 'Verdict of the Basalt Doors',
        objective: 'Unite Matriarch Dagna and Captain Gorim, seal the mountain (dooming Gorim outside), or detonate the magma fault.',
        interactionType: 'NPC',
        targetName: 'Forge-Matriarch Dagna',
        targetAgentId: 'npc_matriarch_dagna',
        icon: 'matriarch_dagna.png',
        locationId: 'ironhold',
        description:
          'Black powder soot streaks your face as you return to the Great Forge. Matriarch Dagna stands beside the blast-door counterweights while Captain Gorim’s outer vanguard fights off raiders at the mountain mouth.',
        options: [
          {
            id: 'iron_opt_unite_clans',
            label: 'Seal Only the Sapper Cut & Rally Gorim’s Sally',
            branchTag: 'Unite Clans',
            nextStepIndex: 'COMPLETE',
            rewardItemId: 'helm_ironhold_thane',
            endingTitle: 'Hammer and Shield United',
            endingSummary:
              'With the sappers crushed, Matriarch Dagna opened the armories to Captain Gorim—forging an unbreakable dwarven shield-wall.',
            resultLog: 'Ironhold’s great horn sounds in unity! Dagna crowns you with an Ironhold Thane Visor.',
          },
          {
            id: 'iron_opt_lockdown',
            label: 'Drop the Basalt Doors: Save Halls, Abandon Gorim',
            branchTag: 'Tragic · Kill Gorim',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 120,
            endingTitle: 'The Sealed Mountain',
            endingSummary:
              'The thousand-ton basalt doors slammed shut to keep the Horde out—locking Captain Gorim outside to die fighting on the freezing ridge.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'KILL_AGENT',
                  agentId: 'npc_guard_gorim',
                  causeOfDeath: 'Locked outside Ironhold’s sealed basalt gates and cut down by Iron Horde raiders.',
                  summary: 'Captain Gorim Slain (Permanent Death)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'ironhold',
                  stabilityDelta: 16,
                  summary: 'Ironhold Citadel: +16% Stability (Gates Sealed)',
                },
              ],
              factionDeltas: { DWARVES: 10, CROWN: -14 },
              storyFlagsGranted: ['guard_gorim_dead', 'ironhold_sealed', 'ironhold_schism_resolved'],
              chronicleTitle: 'Ironhold Sealed; Captain Gorim Left to Die',
              chronicleSummary:
                'Backing Forge-Matriarch Dagna’s lockdown spared the subterranean halls, but doomed Captain Gorim to a lonely death outside the gates.',
            },
            resultLog: 'The basalt gate thunders shut—muffling Captain Gorim’s final battle cry in the snow outside.',
          },
          {
            id: 'iron_opt_collapse_mountain',
            label: 'Detonate the Magma Fault: Collapse Ironhold',
            branchTag: 'Cataclysm · Destroy Ironhold',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 260,
            rewardItemId: 'greathammer_ironhold',
            endingTitle: 'Collapsed Halls of Ironhold',
            endingSummary:
              'Igniting the sapper powder along the magma seam brought the mountain ceiling crashing down—permanently destroying Ironhold, killing Matriarch Dagna and her smiths, and shattering the Forge-Clans.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'DESTROY_LOCATION',
                  locationId: 'ironhold',
                  ruinedName: 'Collapsed Halls of Ironhold',
                  ruinedDescription:
                    'Fractured basalt caverns, dead magma vents, and ash scavengers picking over cold dwarven steel.',
                  casualtyAgentIds: ['npc_matriarch_dagna', 'npc_guard_gorim', 'npc_smith_torin', 'npc_miner_durn'],
                  causeOfDeath: 'Crushed when the magma-seam blast collapsed the caverns of Ironhold.',
                  summary: 'Ironhold Citadel Destroyed (Collapsed Halls)',
                },
                {
                  kind: 'DESTROY_FACTION',
                  factionId: 'DWARVES',
                  summary: 'Ironhold Forge-Clans Shattered (Citadel Collapsed)',
                },
              ],
              factionDeltas: { HORDE: 25, CROWN: -22 },
              storyFlagsGranted: ['ironhold_destroyed', 'dwarves_shattered', 'ironhold_schism_resolved'],
              chronicleTitle: 'The Collapse of Ironhold',
              chronicleSummary:
                'Your catastrophic sabotage along the magma seam brought Ironhold down in rubble, permanently destroying the citadel and shattering the Forge-Clans.',
            },
            resultLog: 'The mountain roars and caves inward behind your boots as you escape clutching the Anvil-Breaker Greathammer!',
          },
        ],
      },
    ],
  },
  {
    id: 'quest_inquisitors_purge',
    title: 'The Sun-Crown Coup',
    summary:
      'Inquisitor Cassian has drafted a secret Writ of Deposition accusing High King Alaric of weakness before the Horde. Expose Cassian before the throne or back the Inquisition’s bloody palace coup.',
    conditions: [{ type: 'MIN_LEVEL', value: 2 }],
    starterCard: {
      title: 'A Writ Signed in Ash',
      npcName: 'Inquisitor Cassian',
      targetAgentId: 'npc_inquisitor_cassian',
      locationId: 'highhaven_city',
      icon: 'inquisitor_cassian.png',
      description:
        'Inquisitor Cassian intercepts you beneath Highhaven’s cathedral arch, holding a crimson-waxed edict. "King Alaric bargains for grain while Warlord Grok sharpens axes. Stand with the Inquisition tonight and we put steel back on the throne!"',
      acceptLabel: 'Examine the Secret Edict',
      refuseLabel: 'Refuse Treason',
    },
    rewards: {
      gold: 230,
      xp: 210,
      itemIds: ['lore_inquisition_edict', 'seal_sun_crown'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'highhaven_city',
          stabilityDelta: 10,
          summary: 'Highhaven Crown City: +10% Stability (Crown Plot Thwarted)',
        },
      ],
      factionDeltas: { CROWN: 20 },
      storyFlagsGranted: ['crown_coup_resolved'],
      chronicleTitle: 'The Sun-Crown Throne Held',
      chronicleSummary:
        'You stepped into the heart of Highhaven’s succession crisis, deciding who commands the Sun-Crown in Tymeria’s darkest hour.',
    },
    steps: [
      {
        id: 'purge_step_1_edict',
        stepNumber: 1,
        title: 'The Royal Archive Seal',
        objective: 'Verify the forged treason charges in Highhaven’s archives before marching to the Oasis Palace of Alerion.',
        interactionType: 'NPC',
        targetName: 'Royal Scribe Aldous',
        targetAgentId: 'npc_scribe_aldous',
        icon: 'scribe_aldous.png',
        locationId: 'highhaven_city',
        description:
          'Royal Scribe Aldous trembles over candlelight as he compares Cassian’s writ against the royal ledger. "The seals are real—Cassian has already placed assassins along King Alaric’s terrace in Alerion!"',
        options: [
          {
            id: 'purge_opt_ride_warn',
            label: 'Ride Hard to Warn King Alaric',
            nextStepId: 'purge_step_2_throne',
            xpDelta: 30,
            resultLog: 'Spurring your mount south along the desert road, you race Cassian’s zealots to Alerion!',
          },
          {
            id: 'purge_opt_march_inquisition',
            label: 'Carry Cassian’s Sealed Orders to Alerion',
            branchTag: 'Coup Vanguard',
            nextStepId: 'purge_step_2_throne',
            xpDelta: 30,
            resultLog: 'You tuck the crimson edict into your breastplate and ride south with Cassian’s silent blades.',
          },
        ],
      },
      {
        id: 'purge_step_2_throne',
        stepNumber: 2,
        title: 'Blood on the Oasis Terrace',
        objective: 'Strike down Inquisitor Cassian to defend High King Alaric, or execute King Alaric to crown the Inquisition.',
        interactionType: 'NPC',
        targetName: 'High King Alaric & Inquisitor Cassian',
        icon: 'inquisitor_cassian.png',
        locationId: 'alerion',
        description:
          'Lanterns sway over the sandstone terrace of Alerion as Inquisitor Cassian’s zealots surround High King Alaric with bare steel. "Choose your sovereign, traveler!" both men bark at once.',
        options: [
          {
            id: 'purge_opt_defend_king',
            label: 'Defend King Alaric & Slay Cassian (Combat)',
            branchTag: 'Kill Cassian · Loyal Crown',
            combatEnemyId: 'mob_inquisition_zealot',
            nextStepIndex: 'COMPLETE',
            rewardItemId: 'plate_sun_crown',
            endingTitle: 'Shield of the Sun-Crown',
            endingSummary:
              'You broke the zealot ring and slew Inquisitor Cassian permanently before the throne, earning King Alaric’s gratitude and Sun-Crown Warplate.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'KILL_AGENT',
                  agentId: 'npc_inquisitor_cassian',
                  causeOfDeath: 'Slain on the Oasis Palace terrace while attempting a coup against High King Alaric.',
                  summary: 'Inquisitor Cassian Slain (Permanent Death)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'alerion',
                  stabilityDelta: 14,
                  summary: 'Oasis of Alerion: +14% Stability (Coup Crushed)',
                },
              ],
              factionDeltas: { CROWN: 26, MERCHANTS: 10 },
              storyFlagsGranted: ['inquisitor_cassian_dead', 'crown_coup_resolved'],
              chronicleTitle: 'Inquisition Coup Crushed at Alerion',
              chronicleSummary:
                'You defended High King Alaric on the sandstone terrace and ended Inquisitor Cassian’s fanaticism permanently.',
            },
            resultLog: 'Inquisitor Cassian falls upon the palace flagstones—High King Alaric awards you Sun-Crown Warplate!',
          },
          {
            id: 'purge_opt_kill_king',
            label: 'Back the Coup & Execute High King Alaric',
            branchTag: 'Regicide · Kill King',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 180,
            rewardItemId: 'blade_inquisitor',
            endingTitle: 'Regicide in the Oasis',
            endingSummary:
              'You drove steel through the Sun-Crown’s last merciful monarch. High King Alaric perished permanently on the terrace, leaving Inquisitor Cassian to rule Tymeria by pyre and edict.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'KILL_AGENT',
                  agentId: 'npc_king_alaric',
                  causeOfDeath: 'Assassinated on the Alerion terrace during Inquisitor Cassian’s night coup.',
                  summary: 'High King Alaric Slain (Permanent Death)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'alerion',
                  stabilityDelta: -16,
                  summary: 'Oasis of Alerion: -16% Stability (Martial Law Declared)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'highhaven_city',
                  stabilityDelta: -10,
                  summary: 'Highhaven Crown City: -10% Stability (Inquisition Regency)',
                },
              ],
              factionDeltas: { CROWN: -10, MERCHANTS: -18, DRUIDS: -14 },
              storyFlagsGranted: ['king_alaric_dead', 'inquisition_regency', 'crown_coup_resolved'],
              chronicleTitle: 'High King Alaric Assassinated in Alerion',
              chronicleSummary:
                'You sided with Inquisitor Cassian’s coup, ending High King Alaric’s reign in blood and plunging the Crown under iron Inquisition rule.',
            },
            resultLog: 'High King Alaric’s crown clatters across the marble; Cassian places the Sun-Purge Blade in your hands.',
          },
        ],
      },
    ],
  },
  {
    id: 'quest_whispering_blood_roots',
    title: 'The Blood-Root Awakening',
    summary:
      'High Warden Veyra prepares to awaken the ancient Blood-Root beneath the Whispering Woods to strangle invading armies. Broker a living sanctuary, unleash the blight, or lead Crown fire-teams to burn the grove to ash.',
    conditions: [{ type: 'MIN_LEVEL', value: 1 }],
    starterCard: {
      title: 'Crimson Sap on the Standing Stones',
      npcName: 'High Warden Veyra',
      targetAgentId: 'npc_warden_veyra',
      locationId: 'whispering_woods',
      icon: 'warden_veyra.png',
      description:
        'High Warden Veyra lowers her antlered staff as crimson sap drips down ancient oaks. "Human kings fell our boughs and orcs burn our glades. Tonight I wake the Blood-Root—unless you give this forest a better promise."',
      acceptLabel: 'Enter the Heartwood Circle',
      refuseLabel: 'Retreat from the Timberline',
    },
    rewards: {
      gold: 175,
      xp: 170,
      itemIds: ['lore_whispering_bloodrite', 'cloak_whispering_boughs'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'whispering_woods',
          stabilityDelta: 14,
          summary: 'Whispering Woods: +14% Stability (Sanctuary Pact Honored)',
        },
      ],
      factionDeltas: { DRUIDS: 24, CROWN: 6 },
      storyFlagsGranted: ['whispering_grove_resolved'],
      chronicleTitle: 'Sanctuary of the Whispering Boughs',
      chronicleSummary:
        'You brokered a sacred boundary with High Warden Veyra, sparing nearby farms from the Blood-Root while protecting the ancient timber.',
    },
    steps: [
      {
        id: 'woods_step_1_stonecircle',
        stepNumber: 1,
        title: 'The Heartwood Stone Circle',
        objective: 'Navigate the thorny glade where druids chant over crimson roots while Crown fire-scouts wait at the treeline.',
        interactionType: 'LOCATION',
        targetName: 'Heartwood Standing Stones',
        icon: 'warden_veyra.png',
        locationId: 'whispering_woods',
        description:
          'Briars writhe across the mossy floor like waking serpents. In the distance, oil-soaked arrows glint along the edge of the clearing.',
        options: [
          {
            id: 'woods_opt_commune',
            label: 'Walk Bare-Handed Into the Circle (WIS DC 11)',
            isCheck: true,
            checkAttribute: 'wis',
            difficultyClass: 11,
            nextStepId: 'woods_step_2_rite',
            failureNextStepId: 'woods_step_2_rite',
            xpDelta: 25,
            resultLog: 'The thrashing briars part peacefully before your steady stride.',
            failureLog: 'Thorns rake your sleeves as you push through to the central altar.',
          },
          {
            id: 'woods_opt_signal_fireteams',
            label: 'Mark the Grove Perimeter for Crown Fire-Teams',
            branchTag: 'Torch Signal',
            nextStepId: 'woods_step_2_rite',
            xpDelta: 20,
            resultLog: 'You hang a bright brass lantern on the ridge oak—Crown arson squads creep forward through the fog.',
          },
        ],
      },
      {
        id: 'woods_step_2_rite',
        stepNumber: 2,
        title: 'Judgment of the Heartwood',
        objective: 'Swear a sanctuary pact with Veyra, unleash the Blood-Root blight, or burn the Whispering Woods and shatter the Druids.',
        interactionType: 'NPC',
        targetName: 'High Warden Veyra',
        targetAgentId: 'npc_warden_veyra',
        icon: 'warden_veyra.png',
        locationId: 'whispering_woods',
        description:
          'The ground trembles beneath the Heartwood oak as High Warden Veyra lifts a bowl of crimson sap. "Speak true: peace for the boughs, wrath upon every walled road, or fire?"',
        options: [
          {
            id: 'woods_opt_sanctuary',
            label: 'Swear the Living Sanctuary Pact (WIS DC 12)',
            branchTag: 'Sanctuary Pact',
            isCheck: true,
            checkAttribute: 'wis',
            difficultyClass: 12,
            nextStepIndex: 'COMPLETE',
            failureNextStepIndex: 'COMPLETE',
            rewardItemId: 'bow_whispering_yew',
            endingTitle: 'Pact of the Living Boughs',
            endingSummary:
              'Veyra poured the crimson sap back into the earth, sparing the Crossroads and gifting you a living Whispering Yew Longbow.',
            resultLog: 'The trembling earth quiets and Veyra presents you with a Whispering Yew Longbow!',
            failureLog: 'Veyra demands harsh tribute from woodcutters, yet she still stays the Blood-Root.',
          },
          {
            id: 'woods_opt_burn_grove',
            label: 'Signal Fire-Teams: Burn the Grove & Shatter Druids (Combat)',
            branchTag: 'Cataclysm · Destroy Grove',
            combatEnemyId: 'mob_wolf',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 180,
            rewardItemId: 'seal_sun_crown',
            endingTitle: 'Charred Boughs of the Whispering Grove',
            endingSummary:
              'Pitch arrows turned the ancient forest into a roaring furnace. High Warden Veyra and Herbalist Rowan fell in the smoke, reducing Whispering Woods to charred ruins and shattering the Circle of Whispering Boughs.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'DESTROY_LOCATION',
                  locationId: 'whispering_woods',
                  ruinedName: 'Charred Boughs of the Whispering Grove',
                  ruinedDescription:
                    'Petrified blackened trunks, ember-fog, and restless cinder-wraiths haunting the burned heart of the forest.',
                  casualtyAgentIds: ['npc_warden_veyra', 'npc_herbalist_rowan'],
                  causeOfDeath: 'Perished defending the Heartwood Circle when Crown fire-teams razed the Whispering Woods.',
                  summary: 'Whispering Woods Destroyed (Charred Boughs)',
                },
                {
                  kind: 'DESTROY_FACTION',
                  factionId: 'DRUIDS',
                  summary: 'Circle of Whispering Boughs Shattered (Grove Burned)',
                },
              ],
              factionDeltas: { CROWN: 22, ELVES: -12 },
              storyFlagsGranted: ['whispering_woods_destroyed', 'druids_shattered', 'whispering_grove_resolved'],
              chronicleTitle: 'The Burning of the Whispering Grove',
              chronicleSummary:
                'You guided Crown fire-teams straight into the Heartwood Circle, permanently destroying the Whispering Woods and shattering the Druids.',
            },
            resultLog: 'A wall of flame consumes the ancient canopy—the Circle of Whispering Boughs is no more.',
          },
          {
            id: 'woods_opt_unleash_blight',
            label: 'Pour the Sap: Unleash Blood-Root on Both Armies',
            branchTag: 'Blight Wrath',
            nextStepIndex: 'COMPLETE',
            rewardItemId: 'tablet_ancients',
            endingTitle: 'The Thorned Reckoning',
            endingSummary:
              'Thorny vines burst across both Crown supply roads and Horde mountain passes, asserting the Druids’ terrifying sovereignty.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'highhaven_city',
                  stabilityDelta: -14,
                  summary: 'Highhaven Crown City: -14% Stability (Roads Choked by Briars)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'highpass',
                  stabilityDelta: -16,
                  summary: 'Frostwind Pass: -16% Stability (Horde Wagons Entangled)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'whispering_woods',
                  stabilityDelta: 18,
                  summary: 'Whispering Woods: +18% Stability (Blood-Root Awakened)',
                },
              ],
              factionDeltas: { DRUIDS: 32, CROWN: -18, HORDE: -18 },
              storyFlagsGranted: ['blood_root_unleashed', 'whispering_grove_resolved'],
              chronicleTitle: 'The Blood-Root Chokes the War Roads',
              chronicleSummary:
                'You helped High Warden Veyra unleash the ancient Blood-Root, crippling Crown and Horde supply columns alike beneath living thorns.',
            },
            resultLog: 'Colossal crimson vines erupt across the borderlands—Veyra presses an Ancient Mastery Tablet into your hand!',
          },
        ],
      },
    ],
  },
  {
    id: 'quest_sunscorched_caravan_betrayal',
    title: 'Poison in the Cisterns',
    summary:
      'Dune-Guide Zara uncovered Syndicate saboteurs lacing the desert wells of Sunscorched Outpost to force Alerion into a water monopoly. Purify the cisterns—or salt and torch the outpost yourself for black-market gold.',
    conditions: [{ type: 'MIN_LEVEL', value: 1 }],
    starterCard: {
      title: 'Bitter Water in the Dunes',
      npcName: 'Dune-Guide Zara',
      targetAgentId: 'npc_nomad_zara',
      locationId: 'alerion',
      icon: 'nomad_zara.png',
      description:
        'Dune-Guide Zara empties a blackened waterskin onto the sunlit stones—dead scorpions tumble out. "Mercenaries paid in Oakhaven coin are poisoning the cisterns at Sunscorched Outpost! Ride east with me before the oasis dries up!"',
      acceptLabel: 'Ride to Sunscorched Outpost',
      refuseLabel: 'Leave the Desert Wells',
    },
    rewards: {
      gold: 165,
      xp: 150,
      itemIds: ['tablet_ancients', 'scroll_technique'],
    },
    worldImpact: {
      worldChanges: [
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'farm_fields',
          stabilityDelta: 15,
          summary: 'Sunscorched Outpost: +15% Stability (Cisterns Purified)',
        },
        {
          kind: 'LOCATION_MUTATION',
          locationId: 'alerion',
          stabilityDelta: 8,
          summary: 'Oasis of Alerion: +8% Stability (Caravan Water Safe)',
        },
      ],
      factionDeltas: { CROWN: 14, MERCHANTS: -8 },
      storyFlagsGranted: ['cisterns_saved'],
      chronicleTitle: 'Sunscorched Cisterns Saved from Sabotage',
      chronicleSummary:
        'You and Dune-Guide Zara purged the saboteurs at Sunscorched Outpost, preserving Alerion’s southern water lifeline.',
    },
    steps: [
      {
        id: 'desert_step_1_cistern',
        stepNumber: 1,
        title: 'Tracks Around the Wellhead',
        objective: 'Locate the hired saboteurs hiding inside the Sunscorched Outpost cistern vault.',
        interactionType: 'LOCATION',
        targetName: 'Sunscorched Cistern Vault',
        icon: 'nomad_zara.png',
        locationId: 'farm_fields',
        description:
          'Heat shimmers over red-sand watchtowers while muffled hammering echoes inside the shaded limestone cisterns.',
        options: [
          {
            id: 'des_opt_track',
            label: 'Drop Silently Into the Cistern Shaft (DEX DC 11)',
            isCheck: true,
            checkAttribute: 'dex',
            difficultyClass: 11,
            nextStepId: 'desert_step_2_saboteurs',
            failureNextStepId: 'desert_step_2_saboteurs',
            xpDelta: 25,
            resultLog: 'You catch the saboteurs mid-pour with crates of bitter rock-salt and fire-oil!',
            failureLog: 'Sand cascades down the steps, alerting the mercenaries as you leap into the vault.',
          },
          {
            id: 'des_opt_charge',
            label: 'Kick Down the Cistern Door',
            nextStepId: 'desert_step_2_saboteurs',
            xpDelta: 20,
            resultLog: 'Sunlight floods the dark cistern vault as the saboteurs whirl around with blades drawn.',
          },
        ],
      },
      {
        id: 'desert_step_2_saboteurs',
        stepNumber: 2,
        title: 'Salt, Fire, or Mercy',
        objective: 'Stop the saboteurs to save Sunscorched Outpost, or join them to glass the outpost for black-market monopoly gold.',
        interactionType: 'NPC',
        targetName: 'Syndicate Cistern Saboteurs',
        icon: 'nomad_zara.png',
        locationId: 'farm_fields',
        description:
          'The mercenary leader holds a heavy sack of alchemical salt over the main spring. "Kill us for desert scraps, or help us torch these towers and split two hundred forty gold from the water-brokers!"',
        options: [
          {
            id: 'des_opt_purify',
            label: 'Slay the Saboteurs & Purify Wells (Combat)',
            branchTag: 'Save Outpost',
            combatEnemyId: 'mob_syndicate_enforcer',
            nextStepIndex: 'COMPLETE',
            endingTitle: 'Clear Waters of the Outpost',
            endingSummary:
              'You cut down the saboteurs and flushed the cisterns clean, keeping Sunscorched Outpost alive under Alerion’s banner.',
            resultLog: 'The saboteurs fall and clean desert springwater flows once more—Zara rewards you with an Ancient Mastery Tablet!',
          },
          {
            id: 'des_opt_raze_outpost',
            label: 'Salt the Wells & Torch Sunscorched Outpost',
            branchTag: 'Cataclysm · Destroy Outpost',
            nextStepIndex: 'COMPLETE',
            rewardBonusGold: 240,
            rewardItemId: 'lantern_ash_watcher',
            endingTitle: 'Glassed Dunes of the Outpost',
            endingSummary:
              'You poisoned the limestone springs and put the watchtowers to the torch—permanently destroying Sunscorched Outpost, killing Outpost Warden Hal, and handing the Syndicate a brutal water monopoly.',
            worldImpactOverride: {
              worldChanges: [
                {
                  kind: 'DESTROY_LOCATION',
                  locationId: 'farm_fields',
                  ruinedName: 'Glassed Dunes of the Outpost',
                  ruinedDescription:
                    'Salt-crusted cistern craters and fire-blackened sandstone walls picked over by desert scavengers.',
                  casualtyAgentIds: ['npc_outpost_warden'],
                  causeOfDeath: 'Slain trying to defend the poisoned cisterns during the burning of Sunscorched Outpost.',
                  summary: 'Sunscorched Outpost Destroyed (Glassed Dunes)',
                },
                {
                  kind: 'LOCATION_MUTATION',
                  locationId: 'alerion',
                  stabilityDelta: -12,
                  summary: 'Oasis of Alerion: -12% Stability (Southern Cisterns Lost)',
                },
              ],
              factionDeltas: { MERCHANTS: 22, CROWN: -24 },
              storyFlagsGranted: ['farm_fields_destroyed', 'water_monopoly_deal'],
              chronicleTitle: 'Sunscorched Outpost Salted and Burned',
              chronicleSummary:
                'For black-market coin, you salted the springs and razed Sunscorched Outpost into glassed dunes—triggering a bitter drought along Alerion’s frontier.',
            },
            resultLog: 'Black smoke climbs over the red dunes as you collect 240 blood-gold and the Ash-Watcher’s Charm!',
          },
        ],
      },
    ],
  },
];

