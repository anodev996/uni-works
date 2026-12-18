import { useEffect, useMemo, useRef, useState } from "react";

export default function SearchableSelect({
  options = [],
  value = "",
  onChange,
  placeholder = "Нажмите для выбора или начните ввод...",
  emptyMessage = "Ничего не найдено",
  disabled = false,
  required = false,
  allowClear = false,
}) {
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  const [query, setQuery] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const selectedOption = useMemo(
    () =>
      options.find(
        (opt) =>
          value !== "" &&
          value !== null &&
          value !== undefined &&
          String(opt.value) === String(value),
      ) || null,
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!isFiltering || !normalized) return options;
    return options.filter((opt) => {
      const haystack = [opt.label, opt.sublabel, opt.searchText]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [options, query, isFiltering]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query, isOpen]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
        setIsFiltering(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const handleSelect = (opt) => {
    onChange(opt.value, opt);
    setIsOpen(false);
    setIsFiltering(false);
    setQuery("");
  };

  const handleOpen = () => {
    if (disabled) return;
    setIsOpen(true);
    setIsFiltering(false);
    setQuery("");
  };

  const handleInputFocus = (e) => {
    handleOpen();
    e.target.select();
  };

  const handleInputChange = (e) => {
    const nextValue = e.target.value;
    setIsOpen(true);
    setIsFiltering(true);
    setQuery(nextValue);
    if (nextValue === "") {
      onChange("", null);
    }
  };

  const handleKeyDown = (e) => {
    if (disabled) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else if (filteredOptions.length > 0) {
        setHighlightedIndex((prev) =>
          prev + 1 < filteredOptions.length ? prev + 1 : 0,
        );
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else if (filteredOptions.length > 0) {
        setHighlightedIndex((prev) =>
          prev - 1 >= 0 ? prev - 1 : filteredOptions.length - 1,
        );
      }
    } else if (e.key === "Enter") {
      if (isOpen && filteredOptions[highlightedIndex]) {
        e.preventDefault();
        handleSelect(filteredOptions[highlightedIndex]);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
      setIsFiltering(false);
      setQuery("");
      inputRef.current?.blur();
    }
  };

  const displayValue = isFiltering ? query : (selectedOption?.label ?? "");

  return (
    <div className="searchable-select" ref={containerRef}>
      <div className="searchable-input-wrap">
        {!isFiltering && selectedOption?.swatch && (
          <span
            className="color-swatch searchable-leading-swatch"
            style={{ backgroundColor: selectedOption.swatch }}
          />
        )}
        <input
          ref={inputRef}
          type="text"
          className={`input searchable-input ${!isFiltering && selectedOption?.swatch ? "with-swatch" : ""}`}
          value={displayValue}
          placeholder={placeholder}
          disabled={disabled}
          aria-required={required}
          aria-expanded={isOpen}
          autoComplete="off"
          onFocus={handleInputFocus}
          onClick={() => {
            if (!isOpen) handleOpen();
          }}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
        />
        <div className="searchable-actions">
          {allowClear && selectedOption && !disabled && (
            <button
              type="button"
              className="searchable-icon-btn"
              title="Очистить"
              tabIndex={-1}
              onMouseDown={(e) => {
                e.preventDefault();
                onChange("", null);
                setQuery("");
                setIsFiltering(false);
                inputRef.current?.focus();
              }}
            >
              ×
            </button>
          )}
          <button
            type="button"
            className="searchable-icon-btn"
            tabIndex={-1}
            disabled={disabled}
            aria-label="Открыть список"
            onMouseDown={(e) => {
              e.preventDefault();
              if (isOpen) {
                setIsOpen(false);
                setIsFiltering(false);
                setQuery("");
              } else {
                handleOpen();
                inputRef.current?.focus();
              }
            }}
          >
            {isOpen ? "▴" : "▾"}
          </button>
        </div>
      </div>

      {isOpen && (
        <div className="searchable-dropdown" role="listbox">
          {filteredOptions.length === 0 ? (
            <div className="searchable-empty">{emptyMessage}</div>
          ) : (
            filteredOptions.map((opt, idx) => {
              const isSelected =
                selectedOption &&
                String(selectedOption.value) === String(opt.value);
              const isActive = idx === highlightedIndex;
              return (
                <div
                  key={opt.value}
                  role="option"
                  aria-selected={Boolean(isSelected)}
                  className={`searchable-option ${isSelected ? "selected" : ""} ${isActive ? "active" : ""}`}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(opt);
                  }}
                >
                  <div className="searchable-option-main">
                    {opt.swatch && (
                      <span
                        className="color-swatch"
                        style={{ backgroundColor: opt.swatch }}
                      />
                    )}
                    <span>{opt.label}</span>
                  </div>
                  {opt.sublabel && (
                    <div className="searchable-option-sub">{opt.sublabel}</div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
