import type { ReactNode } from 'react';

interface PanelProps {
  children: ReactNode;
  className?: string;
}

/**
 * Container padrão de card/painel da interface usando tokens CSS de tema.
 * Centraliza borda, arredondamento e cor de superfície para manter consistência visual (DRY).
 */
export function Panel({ children, className = '' }: PanelProps) {
  return (
    <section
      className={`bg-(--bg-panel-alt) border border-(--border-subtle) rounded-xl flex flex-col min-h-0 overflow-hidden ${className}`.trim()}
    >
      {children}
    </section>
  );
}

interface PanelHeaderProps {
  title: string;
  rightSlot?: ReactNode;
  centered?: boolean;
  className?: string;
}

/**
 * Cabeçalho padronizado para colunas e seções internas (ex.: LIVRO, CAPÍTULO, VERSÍCULO).
 */
export function PanelHeader({
  title,
  rightSlot,
  centered = false,
  className = '',
}: PanelHeaderProps) {
  return (
    <header
      className={`px-3 py-2 border-b border-(--border-subtle) flex items-center shrink-0 ${
        centered ? 'justify-center' : 'justify-between'
      } gap-2 ${className}`.trim()}
    >
      <h2 className="text-[11px] font-semibold tracking-wider text-(--text-muted) uppercase">
        {title}
      </h2>
      {rightSlot}
    </header>
  );
}
