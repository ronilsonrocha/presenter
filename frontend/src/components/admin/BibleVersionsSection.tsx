import { AlertTriangle, CheckCircle2, Download, Plus, Trash2, Upload } from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useId, useRef, useState } from 'react';
import { DOWNLOADABLE_BIBLE_CATALOG } from '../../data/initialMedia';
import { useTransientMessage } from '../../hooks/useTransientMessage';
import type { BibleVersionCode, BibleVersionOption } from '../../types/presenter';
import { Button, IconButton } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface BibleVersionsSectionProps {
  bibleVersions: readonly BibleVersionOption[];
  enabledBibleVersions: readonly BibleVersionCode[];
  onToggleBibleVersion: (code: BibleVersionCode) => void;
  onAddBibleVersion: (version: BibleVersionOption) => void;
  onRemoveBibleVersion: (code: BibleVersionCode) => void;
}

const INPUT_CLASS =
  'bg-(--bg-input) border border-(--border-subtle) rounded-lg px-3 py-2 text-xs text-(--text-primary) focus:outline-none focus:border-(--accent-primary)';

/**
 * Seção "Versões da Bíblia" no Painel Admin:
 * permite adicionar/importar novas traduções, baixar versões no catálogo do sistema,
 * baixar o arquivo da Bíblia instalada, habilitar/desabilitar para os pregadores e excluir.
 */
export function BibleVersionsSection({
  bibleVersions,
  enabledBibleVersions,
  onToggleBibleVersion,
  onAddBibleVersion,
  onRemoveBibleVersion,
}: BibleVersionsSectionProps) {
  const [customCode, setCustomCode] = useState('');
  const [customName, setCustomName] = useState('');
  const [importedFileName, setImportedFileName] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<BibleVersionOption | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useTransientMessage(5000);

  const codeId = useId();
  const nameId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cancelDeleteRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!deleteTarget) {
      return;
    }
    const frameId = requestAnimationFrame(() => {
      cancelDeleteRef.current?.focus();
    });
    return () => cancelAnimationFrame(frameId);
  }, [deleteTarget]);

  const installedCodes = new Set(bibleVersions.map((item) => item.code.toUpperCase()));
  const downloadableItems = DOWNLOADABLE_BIBLE_CATALOG.filter(
    (item) => !installedCodes.has(item.code.toUpperCase()),
  );

  const handleImportFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImportedFileName(file.name);
      if (!customName.trim()) {
        setCustomName(file.name.replace(/\.[^/.]+$/, ''));
      }
      if (!customCode.trim()) {
        const inferredCode = file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[^a-zA-Z0-9]/g, '')
          .slice(0, 6)
          .toUpperCase();
        if (inferredCode) {
          setCustomCode(inferredCode);
        }
      }
    }
    event.target.value = '';
  };

  const handleAddCustomVersion = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedCode = customCode.trim().toUpperCase();
    const trimmedName = customName.trim();

    if (!normalizedCode || !trimmedName) {
      setErrorMessage('Informe a sigla e o nome da versão da Bíblia.');
      return;
    }

    if (installedCodes.has(normalizedCode)) {
      setErrorMessage(`A versão ${normalizedCode} já está cadastrada na igreja.`);
      return;
    }

    const formattedName = trimmedName.toUpperCase().startsWith(normalizedCode)
      ? trimmedName
      : `${normalizedCode} — ${trimmedName}`;

    setErrorMessage('');
    onAddBibleVersion({
      code: normalizedCode,
      name: formattedName,
      source: 'custom',
      fileName: importedFileName,
    });
    setCustomCode('');
    setCustomName('');
    setImportedFileName(null);
    setFeedbackMessage(`Versão ${normalizedCode} adicionada e liberada para os pregadores.`);
  };

  const handleInstallFromCatalog = (version: BibleVersionOption) => {
    if (installedCodes.has(version.code.toUpperCase())) {
      return;
    }
    onAddBibleVersion(version);
    setFeedbackMessage(`Bíblia ${version.code} baixada no sistema com sucesso.`);
  };

  const handleDownloadBibleFile = (version: BibleVersionOption) => {
    const payload = JSON.stringify(
      {
        code: version.code,
        name: version.name,
        exportedAt: new Date().toISOString(),
      },
      null,
      2,
    );
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${version.code.toLowerCase()}-biblia.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setFeedbackMessage(`Arquivo da Bíblia ${version.code} baixado.`);
  };

  return (
    <div className="space-y-5 max-w-3xl xl:max-w-4xl 2xl:max-w-5xl">
      <div>
        <h2 className="text-sm font-bold text-(--text-primary)">Versões da Bíblia</h2>
        <p className="text-xs text-(--text-muted)">
          Adicione, baixe ou exclua traduções da Bíblia e escolha quais ficarão disponíveis para os
          pregadores na aba Bíblia.
        </p>
      </div>

      {/* Formulário para adicionar versão personalizada ou importar arquivo */}
      <form
        method="POST"
        onSubmit={handleAddCustomVersion}
        className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) p-4 space-y-3"
      >
        <div>
          <h3 className="text-xs font-bold text-(--text-primary)">Adicionar Versão da Bíblia</h3>
          <p className="text-[11px] text-(--text-muted)">
            Cadastre uma nova tradução manualmente ou importe um arquivo local de Bíblia.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={codeId} className="text-xs font-medium text-(--text-secondary)">
              Sigla <span aria-hidden="true">*</span>
            </label>
            <input
              id={codeId}
              name="bible_version_code"
              type="text"
              maxLength={8}
              required
              value={customCode}
              onChange={(event) => {
                setCustomCode(event.target.value.toUpperCase());
                if (errorMessage) {
                  setErrorMessage('');
                }
              }}
              placeholder="Ex.: ARC"
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-3">
            <label htmlFor={nameId} className="text-xs font-medium text-(--text-secondary)">
              Nome completo da versão <span aria-hidden="true">*</span>
            </label>
            <input
              id={nameId}
              name="bible_version_name"
              type="text"
              required
              value={customName}
              onChange={(event) => {
                setCustomName(event.target.value);
                if (errorMessage) {
                  setErrorMessage('');
                }
              }}
              placeholder="Ex.: Almeida Revista e Corrigida"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {errorMessage ? (
          <p role="alert" aria-live="polite" className="text-[11px] text-rose-500">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="default"
              size="xs"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Importar arquivo (.json, .txt, .xml)</span>
            </Button>
            {importedFileName ? (
              <span className="text-[11px] text-(--text-muted) truncate max-w-44">
                {importedFileName}
              </span>
            ) : null}
          </div>

          <Button type="submit" variant="accent" size="sm">
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Adicionar Versão</span>
          </Button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,.txt,.xml,.bblx,application/json,text/plain,text/xml"
          onChange={handleImportFile}
          className="sr-only"
          aria-label="Importar arquivo da Bíblia"
        />
      </form>

      {feedbackMessage ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-center gap-2 text-xs text-(--text-primary)"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
          <span>{feedbackMessage}</span>
        </div>
      ) : null}

      {/* Catálogo para baixar Bíblias diretamente dentro do sistema */}
      {downloadableItems.length > 0 ? (
        <div className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) p-4 space-y-2.5">
          <div>
            <h3 className="text-xs font-bold text-(--text-primary)">
              Baixar Bíblias dentro do sistema
            </h3>
            <p className="text-[11px] text-(--text-muted)">
              Clique para baixar novas traduções diretamente para a biblioteca da igreja.
            </p>
          </div>

          <ul className="space-y-1.5">
            {downloadableItems.map((version) => (
              <li
                key={version.code}
                className="rounded-lg border border-(--border-subtle) bg-(--bg-input)/60 px-3 py-2 flex items-center justify-between gap-3"
              >
                <span className="text-xs text-(--text-primary) truncate">{version.name}</span>
                <Button
                  variant="default"
                  size="xs"
                  onClick={() => handleInstallFromCatalog(version)}
                  className="shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Baixar no sistema</span>
                </Button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Lista de Bíblias disponíveis na igreja (habilitar para pregadores, baixar arquivo ou excluir) */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-(--text-muted)">
          Versões Instaladas na Igreja ({bibleVersions.length})
        </h3>

        <ul className="space-y-2">
          {bibleVersions.map((version) => {
            const isEnabled = enabledBibleVersions.includes(version.code);
            const isLastEnabled = isEnabled && enabledBibleVersions.length === 1;
            const isLastInstalled = bibleVersions.length <= 1;

            return (
              <li
                key={version.code}
                className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                  isEnabled
                    ? 'bg-(--bg-selected) border-(--accent-primary)'
                    : 'bg-(--bg-control-subtle) border-(--border-subtle)'
                }`}
              >
                <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isEnabled}
                    disabled={isLastEnabled}
                    onChange={() => onToggleBibleVersion(version.code)}
                    className="w-4 h-4 accent-(--accent-primary) cursor-pointer shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="block text-xs font-medium text-(--text-primary) truncate">
                      {version.name}
                    </span>
                    <span className="block text-[10px] text-(--text-muted)">
                      {isEnabled ? 'Disponível para os pregadores' : 'Oculta para os pregadores'}
                      {version.fileName ? ` · Arquivo: ${version.fileName}` : ''}
                    </span>
                  </div>
                </label>

                <div className="flex items-center gap-1 shrink-0">
                  <IconButton
                    label={`Baixar arquivo da Bíblia ${version.code}`}
                    onClick={() => handleDownloadBibleFile(version)}
                  >
                    <Download className="w-4 h-4" aria-hidden="true" />
                  </IconButton>

                  <IconButton
                    variant="danger"
                    disabled={isLastInstalled}
                    label={
                      isLastInstalled
                        ? 'Mantenha ao menos uma Bíblia instalada'
                        : `Excluir Bíblia ${version.code}`
                    }
                    onClick={() => setDeleteTarget(version)}
                    className={isLastInstalled ? 'opacity-40 cursor-not-allowed' : undefined}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </IconButton>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Modal de confirmação de exclusão de versão bíblica */}
      <Modal
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Confirmar exclusão da Bíblia"
        maxWidthClassName="max-w-sm"
      >
        {deleteTarget ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-(--text-primary)">
                  Deseja realmente excluir {deleteTarget.name}?
                </p>
                <p className="text-(--text-secondary) leading-relaxed">
                  Ela deixará de ficar disponível para seleção pelos pregadores na aba Bíblia.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-(--border-subtle)">
              <Button
                ref={cancelDeleteRef}
                variant="default"
                size="sm"
                onClick={() => setDeleteTarget(null)}
              >
                Não
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  const removedCode = deleteTarget.code;
                  onRemoveBibleVersion(removedCode);
                  setDeleteTarget(null);
                  setFeedbackMessage(`Bíblia ${removedCode} excluída do sistema.`);
                }}
                className="bg-rose-600 border-rose-500 text-white font-semibold hover:bg-rose-500"
              >
                Sim, excluir
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
