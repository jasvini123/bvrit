import { useEffect, useMemo, useState } from "react";

export const TagInput = ({
  label,
  value,
  onChange,
  placeholder = "Type and press Enter",
  error
}) => {
  const tags = useMemo(() => (Array.isArray(value) ? value : []), [value]);
  const [text, setText] = useState("");

  useEffect(() => {
    if (!Array.isArray(value)) {
      onChange?.([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addTag = (raw) => {
    const t = raw.trim();
    if (!t) return;
    if (tags.some((x) => x.toLowerCase() === t.toLowerCase())) return;
    onChange([...tags, t]);
    setText("");
  };

  const removeTag = (tag) => {
    onChange(tags.filter((t) => t !== tag));
  };

  return (
    <div className="form-group">
      {label && <label>{label}</label>}
      <div className="tag-box">
        <div className="tag-list">
          {tags.map((t) => (
            <span key={t} className="tag">
              {t}
              <button
                type="button"
                className="tag-x"
                onClick={() => removeTag(t)}
                aria-label={`Remove ${t}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addTag(text);
            }
          }}
          placeholder={placeholder}
        />
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
};

