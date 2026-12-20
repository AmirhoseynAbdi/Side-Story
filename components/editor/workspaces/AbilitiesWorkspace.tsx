import React, { useMemo, useState } from 'react';
import { GitBranch, Swords, Wand2 } from 'lucide-react';
import { SpellEditor } from '../SpellEditor';
import { AbilityEditor } from '../AbilityEditor';
import { SkillTreeEditor } from '../SkillTreeEditor';
import { modService } from '../../../services/modService';
import { WorkspaceTabBar } from './WorkspaceTabBar';

export type AbilitiesWorkspaceTab = 'spells' | 'skills' | 'tree';

interface AbilitiesWorkspaceProps {
  initialTab?: AbilitiesWorkspaceTab;
  initialSelectedId?: string | null;
  onBack: () => void;
  onSaved?: () => void;
}

export const AbilitiesWorkspace: React.FC<AbilitiesWorkspaceProps> = ({
  initialTab = 'spells',
  initialSelectedId = null,
  onBack,
  onSaved,
}) => {
  const [activeTab, setActiveTab] = useState<AbilitiesWorkspaceTab>(initialTab);

  const counts = useMemo(() => {
    const mods = modService.loadMods();
    return {
      spells: Object.keys(modService.getMergedSpells(mods)).length,
      skills: Object.keys(modService.getMergedAbilities(mods)).length,
      tree: modService.getMergedSkillTree(mods).nodes.length,
    };
  }, [activeTab]);

  return (
    <div data-testid="abilities-workspace" className="h-full flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <WorkspaceTabBar
        title="Abilities"
        icon={<Wand2 size={16} />}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onBack={onBack}
        tabs={[
          {
            id: 'spells',
            label: 'Spells',
            icon: <Wand2 size={13} />,
            count: counts.spells,
            title: 'Arcane spells, mana costs, and scaling',
          },
          {
            id: 'skills',
            label: 'Skills',
            icon: <Swords size={13} />,
            count: counts.skills,
            title: 'Combat stances, martial skills, and stamina costs',
          },
          {
            id: 'tree',
            label: 'Skill Tree',
            icon: <GitBranch size={13} />,
            count: counts.tree,
            title: 'Visual progression branches and unlock rules',
          },
        ]}
      />
      <div className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'spells' ? (
          <SpellEditor initialSelectedId={initialSelectedId} onBack={onBack} />
        ) : activeTab === 'skills' ? (
          <AbilityEditor initialSelectedId={initialSelectedId} onBack={onBack} />
        ) : (
          <SkillTreeEditor
            initialSelectedId={initialSelectedId}
            onBack={onBack}
            onSaved={onSaved}
          />
        )}
      </div>
    </div>
  );
};
