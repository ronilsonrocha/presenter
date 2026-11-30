import { useId } from 'react';
import type { PreacherAddress } from '../../types/presenter';
import { FORM_INPUT_CLASS, TextField } from '../ui/TextField';

const BRAZILIAN_UFS: readonly { code: string; name: string }[] = [
  { code: 'AC', name: 'Acre' },
  { code: 'AL', name: 'Alagoas' },
  { code: 'AP', name: 'Amapá' },
  { code: 'AM', name: 'Amazonas' },
  { code: 'BA', name: 'Bahia' },
  { code: 'CE', name: 'Ceará' },
  { code: 'DF', name: 'Distrito Federal' },
  { code: 'ES', name: 'Espírito Santo' },
  { code: 'GO', name: 'Goiás' },
  { code: 'MA', name: 'Maranhão' },
  { code: 'MT', name: 'Mato Grosso' },
  { code: 'MS', name: 'Mato Grosso do Sul' },
  { code: 'MG', name: 'Minas Gerais' },
  { code: 'PA', name: 'Pará' },
  { code: 'PB', name: 'Paraíba' },
  { code: 'PR', name: 'Paraná' },
  { code: 'PE', name: 'Pernambuco' },
  { code: 'PI', name: 'Piauí' },
  { code: 'RJ', name: 'Rio de Janeiro' },
  { code: 'RN', name: 'Rio Grande do Norte' },
  { code: 'RS', name: 'Rio Grande do Sul' },
  { code: 'RO', name: 'Rondônia' },
  { code: 'RR', name: 'Roraima' },
  { code: 'SC', name: 'Santa Catarina' },
  { code: 'SP', name: 'São Paulo' },
  { code: 'SE', name: 'Sergipe' },
  { code: 'TO', name: 'Tocantins' },
];

interface PreacherAddressFieldsetProps {
  value: PreacherAddress;
  onChange: (next: PreacherAddress) => void;
}

function formatCepInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

/**
 * Bloco estruturado de endereço residencial do pregador dentro do formulário de cadastro/edição.
 * Todos os campos de endereço são obrigatórios, exceto o ponto de referência.
 */
export function PreacherAddressFieldset({ value, onChange }: PreacherAddressFieldsetProps) {
  const stateId = useId();

  const normalizedCountry = value.country.trim().toLowerCase();
  const isBrazil =
    !normalizedCountry || normalizedCountry === 'brasil' || normalizedCountry === 'brazil';

  const updateField = <K extends keyof PreacherAddress>(field: K, fieldValue: PreacherAddress[K]) => {
    onChange({ ...value, [field]: fieldValue });
  };

  return (
    <fieldset className="rounded-xl border border-(--border-subtle) bg-(--bg-input)/35 p-3.5 space-y-3">
      <legend className="text-xs font-semibold text-(--text-primary) px-1.5">
        Endereço Residencial
      </legend>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <TextField
          label="Rua / Avenida"
          name="preacher_address_street"
          type="text"
          autoComplete="address-line1"
          required
          value={value.street}
          onChange={(event) => updateField('street', event.target.value)}
          placeholder="Ex.: Rua das Flores"
          containerClassName="sm:col-span-3"
        />

        <TextField
          label="Número"
          name="preacher_address_number"
          type="text"
          autoComplete="address-line2"
          required
          value={value.number}
          onChange={(event) => updateField('number', event.target.value)}
          placeholder="Ex.: 120"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <TextField
          label="Bairro"
          name="preacher_address_neighborhood"
          type="text"
          autoComplete="address-level3"
          required
          value={value.neighborhood}
          onChange={(event) => updateField('neighborhood', event.target.value)}
          placeholder="Ex.: Centro"
        />

        <TextField
          label="CEP"
          name="preacher_address_postal_code"
          type="text"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={9}
          required
          value={value.postalCode}
          onChange={(event) => updateField('postalCode', formatCepInput(event.target.value))}
          placeholder="00000-000"
        />

        <TextField
          label="Cidade"
          name="preacher_address_city"
          type="text"
          autoComplete="address-level2"
          required
          value={value.city}
          onChange={(event) => updateField('city', event.target.value)}
          placeholder="Ex.: Salvador"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={stateId} className="text-xs font-medium text-(--text-secondary)">
            UF (Estado) <span aria-hidden="true">*</span>
          </label>
          {isBrazil ? (
            <select
              id={stateId}
              name="preacher_address_state"
              autoComplete="address-level1"
              required
              value={value.state}
              onChange={(event) => updateField('state', event.target.value)}
              className={FORM_INPUT_CLASS}
            >
              <option value="">Selecione o estado...</option>
              {BRAZILIAN_UFS.map((uf) => (
                <option key={uf.code} value={uf.code}>
                  {uf.code} — {uf.name}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={stateId}
              name="preacher_address_state"
              type="text"
              autoComplete="address-level1"
              required
              value={value.state}
              onChange={(event) => updateField('state', event.target.value)}
              placeholder="Estado / Província"
              className={FORM_INPUT_CLASS}
            />
          )}
        </div>

        <TextField
          label="País"
          name="preacher_address_country"
          type="text"
          autoComplete="country-name"
          required
          value={value.country}
          onChange={(event) => updateField('country', event.target.value)}
          placeholder="Ex.: Brasil"
        />
      </div>

      <TextField
        label="Ponto de referência (opcional)"
        name="preacher_address_reference"
        type="text"
        value={value.referencePoint}
        onChange={(event) => updateField('referencePoint', event.target.value)}
        placeholder="Ex.: Próximo à praça, em frente ao mercado..."
      />
    </fieldset>
  );
}
