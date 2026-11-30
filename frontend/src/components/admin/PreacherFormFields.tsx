import { useId } from 'react';
import type { PreacherFormDraft } from '../../utils/preacher';
import { PreacherAddressFieldset } from './PreacherAddressFieldset';

interface PreacherFormFieldsProps {
  value: PreacherFormDraft;
  onChange: (next: PreacherFormDraft) => void;
}

const INPUT_CLASS =
  'bg-(--bg-input) border border-(--border-subtle) rounded-lg px-3 py-2 text-xs text-(--text-primary) focus:outline-none focus:border-(--accent-primary)';

/**
 * Campos reutilizáveis (DRY) do cadastro e da edição de pregadores no Painel Admin.
 */
export function PreacherFormFields({ value, onChange }: PreacherFormFieldsProps) {
  const firstNameId = useId();
  const lastNameId = useId();
  const emailId = useId();
  const phoneId = useId();
  const roleId = useId();
  const ageId = useId();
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
        <div className="flex flex-col gap-1.5">
          <label htmlFor={firstNameId} className="text-xs font-medium text-(--text-secondary)">
            Nome <span aria-hidden="true">*</span>
          </label>
          <input
            id={firstNameId}
            name="preacher_first_name"
            type="text"
            autoComplete="given-name"
            required
            value={value.firstName}
            onChange={(event) => updateField('firstName', event.target.value)}
            placeholder="Ex.: Daniel"
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={lastNameId} className="text-xs font-medium text-(--text-secondary)">
            Sobrenome <span aria-hidden="true">*</span>
          </label>
          <input
            id={lastNameId}
            name="preacher_last_name"
            type="text"
            autoComplete="family-name"
            required
            value={value.lastName}
            onChange={(event) => updateField('lastName', event.target.value)}
            placeholder="Ex.: Costa"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={emailId} className="text-xs font-medium text-(--text-secondary)">
            E-mail do pregador (1º acesso e senha) <span aria-hidden="true">*</span>
          </label>
          <input
            id={emailId}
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
            className={INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={phoneId} className="text-xs font-medium text-(--text-secondary)">
            Telefone <span aria-hidden="true">*</span>
          </label>
          <input
            id={phoneId}
            name="preacher_phone"
            type="tel"
            autoComplete="tel"
            required
            value={value.phone}
            onChange={(event) => updateField('phone', event.target.value)}
            placeholder="(11) 99999-9999"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={roleId} className="text-xs font-medium text-(--text-secondary)">
            Função <span aria-hidden="true">*</span>
          </label>
          <input
            id={roleId}
            name="preacher_role"
            type="text"
            required
            value={value.roleLabel}
            onChange={(event) => updateField('roleLabel', event.target.value)}
            placeholder="Ex.: Pastor, Evangelista, Mídia"
            className={INPUT_CLASS}
          />
        </div>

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

        <div className="flex flex-col gap-1.5">
          <label htmlFor={ageId} className="text-xs font-medium text-(--text-secondary)">
            Idade <span aria-hidden="true">*</span>
          </label>
          <input
            id={ageId}
            name="preacher_age"
            type="text"
            inputMode="numeric"
            maxLength={3}
            pattern="[0-9]{1,3}"
            required
            value={value.age}
            onChange={(event) => updateField('age', event.target.value.replace(/\D/g, ''))}
            placeholder="Ex.: 35"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <PreacherAddressFieldset
        value={value.address}
        onChange={(nextAddress) => updateField('address', nextAddress)}
      />
    </div>
  );
}
