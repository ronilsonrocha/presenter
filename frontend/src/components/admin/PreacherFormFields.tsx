import { useId } from 'react';
import type { PreacherFormDraft } from '../../utils/preacher';
import { TextField } from '../ui/TextField';
import { PreacherAddressFieldset } from './PreacherAddressFieldset';

interface PreacherFormFieldsProps {
  value: PreacherFormDraft;
  onChange: (next: PreacherFormDraft) => void;
}

/**
 * Campos reutilizáveis (DRY) do cadastro e da edição de pregadores no Painel Admin.
 */
export function PreacherFormFields({ value, onChange }: PreacherFormFieldsProps) {
  const genderGroupName = useId();

  const updateField = <K extends keyof PreacherFormDraft>(
    field: K,
    fieldValue: PreacherFormDraft[K],
  ) => {
    onChange({ ...value, [field]: fieldValue });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <TextField
          label="Nome"
          name="preacher_first_name"
          type="text"
          autoComplete="given-name"
          required
          value={value.firstName}
          onChange={(event) => updateField('firstName', event.target.value)}
          placeholder="Ex.: Daniel"
        />

        <TextField
          label="Sobrenome"
          name="preacher_last_name"
          type="text"
          autoComplete="family-name"
          required
          value={value.lastName}
          onChange={(event) => updateField('lastName', event.target.value)}
          placeholder="Ex.: Costa"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <TextField
          label="E-mail do pregador (1º acesso e senha)"
          name="preacher_email"
          type="email"
          autoComplete="email"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={value.email}
          onChange={(event) => updateField('email', event.target.value)}
          placeholder="pregador@exemplo.com"
        />

        <TextField
          label="Telefone"
          name="preacher_phone"
          type="tel"
          autoComplete="tel"
          required
          value={value.phone}
          onChange={(event) => updateField('phone', event.target.value)}
          placeholder="(11) 99999-9999"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <TextField
          label="Função"
          name="preacher_role"
          type="text"
          required
          value={value.roleLabel}
          onChange={(event) => updateField('roleLabel', event.target.value)}
          placeholder="Ex.: Pastor, Evangelista, Mídia"
        />

        <fieldset className="flex flex-col gap-1.5">
          <legend className="text-xs font-medium text-(--text-secondary)">
            Sexo <span aria-hidden="true">*</span>
          </legend>
          <div className="flex items-center gap-4 h-8.5">
            {(['Masculino', 'Feminino'] as const).map((gender) => (
              <label
                key={gender}
                className="inline-flex items-center gap-1.5 text-xs text-(--text-primary) cursor-pointer"
              >
                <input
                  type="radio"
                  name={genderGroupName}
                  value={gender}
                  required
                  checked={value.gender === gender}
                  onChange={() => updateField('gender', gender)}
                  className="w-3.5 h-3.5 accent-(--accent-primary) cursor-pointer"
                />
                <span>{gender}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <TextField
          label="Idade"
          name="preacher_age"
          type="text"
          inputMode="numeric"
          maxLength={3}
          pattern="[0-9]{1,3}"
          required
          value={value.age}
          onChange={(event) => updateField('age', event.target.value.replace(/\D/g, ''))}
          placeholder="Ex.: 35"
        />
      </div>

      <PreacherAddressFieldset
        value={value.address}
        onChange={(nextAddress) => updateField('address', nextAddress)}
      />
    </div>
  );
}
