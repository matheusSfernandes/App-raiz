import { useId } from 'react';

const longDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long', timeZone: 'UTC' });

// O navegador controla a ordem dos campos nativos. A legenda confirma o dia sem converter o fuso.
export default function DateInput({ value, 'aria-describedby': describedBy, ...props }) {
  const hintId = useId();
  const date = value ? new Date(value + 'T00:00:00Z') : null;
  const valid = date && !Number.isNaN(date.getTime());
  return (
    <>
      <input {...props} type="date" lang="pt-BR" value={value} aria-describedby={[describedBy, valid && hintId].filter(Boolean).join(' ') || undefined} />
      {valid && <small className="date-hint" id={hintId} aria-hidden="true">
        {longDate.format(date)}
      </small>}
    </>
  );
}
