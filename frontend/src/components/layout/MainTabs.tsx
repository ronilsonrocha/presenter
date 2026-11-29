import {
  BookOpen,
  Image as ImageIcon,
  Music,
  PlaySquare,
  Settings,
  SlidersHorizontal,
  Video,
} from 'lucide-react';
import type { WorkspaceTab, WorkspaceTabId } from '../../types/presenter';
import { IconButton } from '../ui/Button';

const WORKSPACE_TABS: readonly WorkspaceTab[] = [
  { id: 'biblia', label: 'Bíblia', icon: BookOpen },
  { id: 'musicas', label: 'Músicas', icon: Music },
  { id: 'imagens', label: 'Imagens', icon: ImageIcon },
  { id: 'apresentacao', label: 'Apresentação', icon: PlaySquare },
  { id: 'videos', label: 'Vídeos', icon: Video },
];

interface MainTabsProps {
  activeTab: WorkspaceTabId;
  onSelectTab: (tab: WorkspaceTabId) => void;
  onOpenDisplaySettings: () => void;
  onOpenSettings: () => void;
}

/**
 * Barra horizontal de abas do módulo central + ações utilitárias à direita.
 * Mantém as abas em uma única linha (`flex-nowrap overflow-x-auto`) e usa `aria-selected`
 * para sincronizar estado acessível com o indicador visual.
 */
export function MainTabs({
  activeTab,
  onSelectTab,
  onOpenDisplaySettings,
  onOpenSettings,
}: MainTabsProps) {
  return (
    <div className="border-b border-(--border-subtle) flex items-center justify-between gap-2 shrink-0">
      <div className="flex items-center min-w-0 flex-1">
        <div
          role="tablist"
          aria-label="Módulos de conteúdo"
          className="flex items-center gap-1 overflow-x-auto custom-scrollbar flex-nowrap"
        >
          {WORKSPACE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = tab.id === activeTab;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center gap-1.5 px-2.5 py-2.5 text-xs whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                  isSelected
                    ? 'text-(--text-primary) font-semibold'
                    : 'text-(--text-muted) hover:text-(--text-primary) font-medium'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isSelected ? 'text-(--accent-primary)' : 'text-(--text-muted)'
                  }`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Utilitários globais de exibição e configurações */}
      <div className="flex items-center gap-1 shrink-0 pb-1">
        <IconButton label="Ajustes de exibição" onClick={onOpenDisplaySettings}>
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
        </IconButton>
        <IconButton label="Configurações" onClick={onOpenSettings}>
          <Settings className="w-4 h-4" aria-hidden="true" />
        </IconButton>
      </div>
    </div>
  );
}
