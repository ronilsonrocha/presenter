import { Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { type ChangeEvent, useId, useRef } from 'react';
import type { ChurchProfile } from '../../types/presenter';
import { Button } from '../ui/Button';

interface ChurchProfileSectionProps {
  church: ChurchProfile;
  onUpdateChurch: (next: ChurchProfile) => void;
}

const INPUT_CLASS =
  'bg-(--bg-input) border border-(--border-subtle) rounded-lg px-3 py-2 text-xs text-(--text-primary) focus:outline-none focus:border-(--accent-primary)';

/**
 * Seção "Dados da Igreja" do Painel Admin:
 * inclui upload da imagem de fundo da tela de perfis e os campos completos da igreja.
 */
export function ChurchProfileSection({ church, onUpdateChurch }: ChurchProfileSectionProps) {
  const bgInputRef = useRef<HTMLInputElement>(null);

  const churchNameId = useId();
  const churchStreetId = useId();
  const churchNumberId = useId();
  const churchReferenceId = useId();
  const churchCityId = useId();
  const churchPhoneId = useId();
  const churchEmailId = useId();
  const churchLeadId = useId();

  const handleBackgroundPick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onUpdateChurch({ ...church, backgroundImageUrl: URL.createObjectURL(file) });
    }
    event.target.value = '';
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
              onClick={() => bgInputRef.current?.click()}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{church.backgroundImageUrl ? 'Alterar imagem' : 'Enviar imagem de fundo'}</span>
            </Button>

            {church.backgroundImageUrl ? (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => onUpdateChurch({ ...church, backgroundImageUrl: null })}
                className="text-rose-400 hover:text-rose-300"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Remover fundo</span>
              </Button>
            ) : null}
          </div>
        </div>

        <input
          ref={bgInputRef}
          type="file"
          accept="image/*"
          onChange={handleBackgroundPick}
          className="sr-only"
          aria-label="Imagem de fundo da tela de perfis"
        />
      </div>

      {/* Formulário principal com dados completos da igreja */}
      <div className="rounded-xl border border-(--border-subtle) bg-(--bg-control-subtle) p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="flex flex-col gap-1.5 sm:col-span-4">
          <label htmlFor={churchNameId} className="text-xs font-medium text-(--text-secondary)">
            Nome da igreja
          </label>
          <input
            id={churchNameId}
            type="text"
            value={church.name}
            onChange={(event) => onUpdateChurch({ ...church, name: event.target.value })}
            placeholder="Nome oficial da igreja"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-3">
          <label htmlFor={churchStreetId} className="text-xs font-medium text-(--text-secondary)">
            Rua / Avenida
          </label>
          <input
            id={churchStreetId}
            type="text"
            autoComplete="address-line1"
            value={church.street}
            onChange={(event) => onUpdateChurch({ ...church, street: event.target.value })}
            placeholder="Ex.: Av. Paulista"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-1">
          <label htmlFor={churchNumberId} className="text-xs font-medium text-(--text-secondary)">
            Número
          </label>
          <input
            id={churchNumberId}
            type="text"
            autoComplete="address-line2"
            value={church.number}
            onChange={(event) => onUpdateChurch({ ...church, number: event.target.value })}
            placeholder="Ex.: 1000"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor={churchReferenceId} className="text-xs font-medium text-(--text-secondary)">
            Ponto de referência
          </label>
          <input
            id={churchReferenceId}
            type="text"
            value={church.referencePoint}
            onChange={(event) => onUpdateChurch({ ...church, referencePoint: event.target.value })}
            placeholder="Ex.: Próximo à praça central"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor={churchCityId} className="text-xs font-medium text-(--text-secondary)">
            Cidade / Estado
          </label>
          <input
            id={churchCityId}
            type="text"
            autoComplete="address-level2"
            value={church.city}
            onChange={(event) => onUpdateChurch({ ...church, city: event.target.value })}
            placeholder="Ex.: São Paulo - SP"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor={churchPhoneId} className="text-xs font-medium text-(--text-secondary)">
            Telefone
          </label>
          <input
            id={churchPhoneId}
            type="tel"
            autoComplete="tel"
            value={church.phone}
            onChange={(event) => onUpdateChurch({ ...church, phone: event.target.value })}
            placeholder="(11) 99999-0000"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor={churchEmailId} className="text-xs font-medium text-(--text-secondary)">
            E-mail da igreja
          </label>
          <input
            id={churchEmailId}
            type="email"
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={church.email}
            onChange={(event) => onUpdateChurch({ ...church, email: event.target.value })}
            placeholder="contato@igreja.com"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-4">
          <label htmlFor={churchLeadId} className="text-xs font-medium text-(--text-secondary)">
            Pastor responsável
          </label>
          <input
            id={churchLeadId}
            type="text"
            value={church.pastorLead}
            onChange={(event) => onUpdateChurch({ ...church, pastorLead: event.target.value })}
            placeholder="Ex.: Pr. João Silva"
            className={INPUT_CLASS}
          />
        </div>
      </div>
    </div>
  );
}
