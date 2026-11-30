import { Image as ImageIcon, Save, Trash2, Upload } from 'lucide-react';
import { type ChangeEvent, useRef, useState } from 'react';
import { ApiError } from '../../api/client';
import { useTransientMessage } from '../../hooks/useTransientMessage';
import type { ChurchProfile } from '../../types/presenter';
import { validateImageUpload } from '../../utils/mediaFactories';
import { Button } from '../ui/Button';
import { StatusBanner } from '../ui/StatusBanner';
import { TextField } from '../ui/TextField';

const MAX_BACKGROUND_SIZE_MB = 15;

interface ChurchProfileSectionProps {
  church: ChurchProfile;
  onUpdateChurch: (next: ChurchProfile) => void;
  onSaveChurch?: (next: ChurchProfile) => Promise<void>;
  onUploadBackground?: (file: File | null) => Promise<void>;
}

/**
 * Seção "Dados da Igreja" do Painel Admin:
 * envia alterações cadastrais e imagem de fundo diretamente para `/api/accounts/church/`.
 */
export function ChurchProfileSection({
  church,
  onUpdateChurch,
  onSaveChurch,
  onUploadBackground,
}: ChurchProfileSectionProps) {
  const [uploadError, setUploadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useTransientMessage(5000);
  const bgInputRef = useRef<HTMLInputElement>(null);

  const handleBackgroundPick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    const validationError = validateImageUpload(file, MAX_BACKGROUND_SIZE_MB);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setUploadError('');
    if (onUploadBackground) {
      setIsSaving(true);
      try {
        await onUploadBackground(file);
        setFeedback('Imagem de fundo da igreja atualizada.');
      } catch (error) {
        setUploadError(error instanceof ApiError ? error.message : 'Erro ao enviar imagem.');
      } finally {
        setIsSaving(false);
      }
    } else {
      onUpdateChurch({ ...church, backgroundImageUrl: URL.createObjectURL(file) });
    }
  };

  const handleRemoveBackground = async () => {
    setUploadError('');
    if (onUploadBackground) {
      setIsSaving(true);
      try {
        await onUploadBackground(null);
        setFeedback('Imagem de fundo removida.');
      } catch (error) {
        setUploadError(error instanceof ApiError ? error.message : 'Erro ao remover imagem.');
      } finally {
        setIsSaving(false);
      }
    } else {
      onUpdateChurch({ ...church, backgroundImageUrl: null });
    }
  };

  const handlePersistChurch = async () => {
    if (!onSaveChurch) {
      return;
    }
    setUploadError('');
    setIsSaving(true);
    try {
      await onSaveChurch(church);
      setFeedback('Dados da igreja salvos com sucesso.');
    } catch (error) {
      setUploadError(error instanceof ApiError ? error.message : 'Erro ao salvar dados da igreja.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4 max-w-3xl xl:max-w-4xl 2xl:max-w-5xl">
      <div>
        <h2 className="text-sm font-bold text-(--text-primary)">Dados da Igreja</h2>
        <p className="text-xs text-(--text-muted)">
          Essas informações e a imagem de fundo personalizam a tela de seleção de perfis.
        </p>
      </div>

      {/* Upload da imagem de fundo da tela de seleção de perfis */}
      <div className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5">
        <div className="w-full sm:w-36 h-20 rounded-lg border border-(--border-subtle) bg-(--bg-input) overflow-hidden flex items-center justify-center shrink-0">
          {church.backgroundImageUrl ? (
            <img
              src={church.backgroundImageUrl}
              alt="Prévia do fundo da tela de perfis"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-(--text-faint)">
              <ImageIcon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[10px]">Sem fundo</span>
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <p className="text-xs font-semibold text-(--text-primary)">
              Imagem de fundo da tela de perfis
            </p>
            <p className="text-[11px] text-(--text-muted)">
              Fica aplicada em toda a tela onde aparecem os dados da igreja e os perfis dos
              pregadores.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="default"
              size="xs"
              disabled={isSaving}
              onClick={() => bgInputRef.current?.click()}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{church.backgroundImageUrl ? 'Alterar imagem' : 'Enviar imagem de fundo'}</span>
            </Button>

            {church.backgroundImageUrl ? (
              <Button
                variant="ghost"
                size="xs"
                disabled={isSaving}
                onClick={() => void handleRemoveBackground()}
                className="text-rose-400 hover:text-rose-300"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Remover fundo</span>
              </Button>
            ) : null}
          </div>

          {feedback ? <StatusBanner message={feedback} /> : null}

          {uploadError ? (
            <p role="alert" aria-live="polite" className="text-[11px] text-rose-500">
              {uploadError}
            </p>
          ) : null}
        </div>

        <input
          ref={bgInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleBackgroundPick(e)}
          className="sr-only"
          aria-label="Imagem de fundo da tela de perfis"
        />
      </div>

      {/* Formulário principal com dados completos da igreja */}
      <div className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <TextField
          label="Nome da igreja"
          type="text"
          value={church.name}
          onChange={(event) => onUpdateChurch({ ...church, name: event.target.value })}
          placeholder="Nome oficial da igreja"
          containerClassName="sm:col-span-4"
        />

        <TextField
          label="Rua / Avenida"
          type="text"
          autoComplete="address-line1"
          value={church.street}
          onChange={(event) => onUpdateChurch({ ...church, street: event.target.value })}
          placeholder="Ex.: Av. Paulista"
          containerClassName="sm:col-span-3"
        />

        <TextField
          label="Número"
          type="text"
          autoComplete="address-line2"
          value={church.number}
          onChange={(event) => onUpdateChurch({ ...church, number: event.target.value })}
          placeholder="Ex.: 1000"
          containerClassName="sm:col-span-1"
        />

        <TextField
          label="Ponto de referência"
          type="text"
          value={church.referencePoint}
          onChange={(event) => onUpdateChurch({ ...church, referencePoint: event.target.value })}
          placeholder="Ex.: Próximo à praça central"
          containerClassName="sm:col-span-2"
        />

        <TextField
          label="Cidade / Estado"
          type="text"
          autoComplete="address-level2"
          value={church.city}
          onChange={(event) => onUpdateChurch({ ...church, city: event.target.value })}
          placeholder="Ex.: São Paulo - SP"
          containerClassName="sm:col-span-2"
        />

        <TextField
          label="Telefone"
          type="tel"
          autoComplete="tel"
          value={church.phone}
          onChange={(event) => onUpdateChurch({ ...church, phone: event.target.value })}
          placeholder="(11) 99999-0000"
          containerClassName="sm:col-span-2"
        />

        <TextField
          label="E-mail da igreja"
          type="email"
          autoComplete="email"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          value={church.email}
          onChange={(event) => onUpdateChurch({ ...church, email: event.target.value })}
          placeholder="contato@igreja.com"
          containerClassName="sm:col-span-2"
        />

        <TextField
          label="Pastor responsável"
          type="text"
          value={church.pastorLead}
          onChange={(event) => onUpdateChurch({ ...church, pastorLead: event.target.value })}
          placeholder="Ex.: Pr. João Silva"
          containerClassName="sm:col-span-4"
        />

        {onSaveChurch ? (
          <div className="sm:col-span-4 flex justify-end pt-1">
            <Button
              variant="accent"
              size="sm"
              disabled={isSaving}
              onClick={() => void handlePersistChurch()}
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isSaving ? 'Salvando...' : 'Salvar dados da igreja'}</span>
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
