import { LANGUAGE_OPTIONS, getPreferredLanguage, setPreferredLanguage } from "../utils/language";

function LanguageSelector({ onChange }) {
  const currentLanguage = getPreferredLanguage();

  const handleChange = (event) => {
    const language = event.target.value;
    setPreferredLanguage(language);
    if (onChange) onChange(language);
  };

  return (
    <div className="language-selector">
      <label htmlFor="language-select">Language</label>
      <select id="language-select" value={currentLanguage} onChange={handleChange}>
        {LANGUAGE_OPTIONS.map((option) => (
          <option key={option.code} value={option.code}>
            {option.label}
          </option>
        ))}
      </select>
      <style>{`
        .language-selector {
          display: inline-flex;
          align-items: center;
          gap: 12px;
          color: white;
          font-size: 0.95rem;
          font-weight: 600;
        }

        .language-selector label {
          color: #94a3b8;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          font-size: 0.72rem;
        }

        .language-selector select {
          min-width: 160px;
          padding: 10px 14px;
          border-radius: 14px;
          border: 1px solid rgba(255,255,255,0.14);
          background: rgba(15, 23, 42, 0.92);
          color: white;
          outline: none;
        }
      `}</style>
    </div>
  );
}

export default LanguageSelector;
