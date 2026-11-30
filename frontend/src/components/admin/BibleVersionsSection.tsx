import { Download, Plus, Trash2, Upload } from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { exportBibleVersionJson, fetchDownloadableBibleCatalog } from '../../api/biblia';
import { ApiError } from '../../api/client';
import { useTransientMessage } from '../../hooks/useTransientMessage';
import type { BibleVersionCode, BibleVersionOption } from '../../types/presenter';
import { Button, IconButton } from '../ui/Button';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { StatusBanner } from '../ui/StatusBanner';
import { TextField } from '../ui/TextField';

interface BibleVersionsSectionProps {
  bibleVersions: readonly BibleVersionOption[];
  enabledBibleVersions: readonly BibleVersionCode[];
  onToggleBibleVersion: (code: BibleVersionCode) => Promise<void> | void;
  onAddBibleVersion: (
    version: BibleVersionOption & { file?: File | null },
  ) => Promise<void> | void;
  onInstallCatalogVersion?: (version: BibleVersionOption) => Promise<void> | void;
  onRemoveBibleVersion: (code: BibleVersionCode) => Promise<void> | void;
}

/**
 * Seção "Versões da Bíblia" no Painel Admin:
 * integrada com `/api/biblia/versions/`, catálogo oficial e exportação JSON.
 */
export function BibleVersionsSection({
  bibleVersions,
  enabledBibleVersions,
  onToggleBibleVersion,
  onAddBibleVersion,
  onInstallCatalogVersion,
  onRemoveBibleVersion,
}: BibleVersionsSectionProps) {
  const [customCode, setCustomCode] = useState('');
  const [customName, setCustomName] = useState('');
  const [importedFile, setImportedFile] = useState<File | null>(null);
  const [catalogVersions, setCatalogVersions] = useState<readonly BibleVersionOption[]>([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<BibleVersionOption | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useTransientMessage(5000);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    void fetchDownloadableBibleCatalog()
      .then((items) => {
        if (active) {
          setCatalogVersions(items);
        }
      })
      .catch(() => {
        // Mantém catálogo padrão se não houver conexão no momento
      });
    return () => {
      active = false;
    };
  }, [bibleVersions]);

  const installedCodes = new Set(bibleVersions.map((item) => item.code.toUpperCase()));
  const downloadableItems = catalogVersions.filter(
    (item) => !installedCodes.has(item.code.toUpperCase()),
  );

  const handleImportFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setImportedFile(file);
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

  const handleAddCustomVersion = async (event: FormEvent<HTMLFormElement>) => {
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
    setIsSubmitting(true);
    try {
      await onAddBibleVersion({
        code: normalizedCode,
        name: formattedName,
        source: 'custom',
        fileName: importedFile?.name ?? null,
        file: importedFile,
      });
      setCustomCode('');
      setCustomName('');
      setImportedFile(null);
      setFeedbackMessage(`Versão ${normalizedCode} adicionada e liberada para os pregadores.`);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Erro ao cadastrar versão da Bíblia.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInstallFromCatalog = async (version: BibleVersionOption) => {
    if (installedCodes.has(version.code.toUpperCase())) {
      return;
    }
    try {
      if (onInstallCatalogVersion) {
        await onInstallCatalogVersion(version);
      } else {
        await onAddBibleVersion(version);
      }
      setFeedbackMessage(`Bíblia ${version.code} baixada no sistema com sucesso.`);
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError ? error.message : 'Erro ao baixar versão do catálogo.',
      );
    }
  };

  const handleDownloadBibleFile = async (version: BibleVersionOption) => {
    let payload: unknown = {
      code: version.code,
      name: version.name,
      exportedAt: new Date().toISOString(),
    };

    if (version.id !== undefined) {
      try {
        payload = await exportBibleVersionJson(version.id);
      } catch {
        // Fallback com metadados básicos se falhar
      }
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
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

      <form
        method="POST"
        onSubmit={(e) => void handleAddCustomVersion(e)}
        className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) p-4 space-y-3"
      >
        <div>
          <h3 className="text-xs font-bold text-(--text-primary)">Adicionar Versão da Bíblia</h3>
          <p className="text-[11px] text-(--text-muted)">
            Cadastre uma nova tradução manualmente ou importe um arquivo JSON estruturado.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <TextField
            label="Sigla"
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
          />

          <TextField
            label="Nome completo da versão"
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
            containerClassName="sm:col-span-3"
          />
        </div>

        {errorMessage ? (
          <p role="alert" aria-live="polite" className="text-[11px] text-rose-500">
            {errorMessage}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2 min-w-0">
            <Button variant="default" size="xs" onClick={() => fileInputRef.current?.click()}>
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Importar arquivo (.json)</span>
            </Button>
            {importedFile ? (
              <span className="text-[11px] text-(--text-muted) truncate max-w-44">
                {importedFile.name}
              </span>
            ) : null}
          </div>

          <Button type="submit" variant="accent" size="sm" disabled={isSubmitting}>
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isSubmitting ? 'Adicionando...' : 'Adicionar Versão'}</span>
          </Button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportFile}
          className="sr-only"
          aria-label="Importar arquivo da Bíblia"
        />
      </form>

      {feedbackMessage ? <StatusBanner message={feedbackMessage} /> : null}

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
                  onClick={() => void handleInstallFromCatalog(version)}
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
                    onChange={() => void onToggleBibleVersion(version.code)}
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
                    onClick={() => void handleDownloadBibleFile(version)}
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

      <ConfirmDialog
        isOpen={deleteTarget !== null}
        title="Confirmar exclusão da Bíblia"
        question={`Deseja realmente excluir ${deleteTarget?.name ?? ''}?`}
        description="Ela deixará de ficar disponível para seleção pelos pregadores na aba Bíblia."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) {
            return;
          }
          const removedCode = deleteTarget.code;
          setDeleteTarget(null);
          void Promise.resolve(onRemoveBibleVersion(removedCode))
            .then(() => {
              setFeedbackMessage(`Bíblia ${removedCode} excluída do sistema.`);
            })
            .catch((error: unknown) => {
              setErrorMessage(
                error instanceof ApiError ? error.message : 'Erro ao excluir versão da Bíblia.',
              );
            });
        }}
      />
    </div>
  );
}
