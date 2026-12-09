/** Campo de texto para listas separadas por vírgula (salvas em minúsculas). */
export function ListField({ label, value, onChange }: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <label className="field">
      <span className="mono">{label}</span>
      <textarea rows={3} value={value.join(', ')} onChange={e => onChange(e.target.value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean))} />
    </label>
  )
}
