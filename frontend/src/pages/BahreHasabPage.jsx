import { useMemo, useState } from 'react';
import { calculateBahreHasab, getEthiopianYear } from '../utils/ethiopianDate';

/**
 * Bahre Hasab (ባህረ ሐሳብ) — Ethiopian Orthodox Calendar Calculator.
 * Uses the shared Ethiopian calendar helper in `src/utils/ethiopianDate.js`.
 */
export default function BahreHasabPage() {
  const estYear = getEthiopianYear(new Date());
  const [year, setYear] = useState(estYear);
  const [calculatedYear, setCalculatedYear] = useState(estYear);
  const results = useMemo(() => {
    try {
      return calculateBahreHasab(calculatedYear);
    } catch {
      return null;
    }
  }, [calculatedYear]);

  const handleCalculate = () => {
    const parsedYear = Number.parseInt(year, 10);
    if (Number.isNaN(parsedYear)) return;
    setCalculatedYear(parsedYear);
    if ('vibrate' in navigator) navigator.vibrate(50);
  };

  const fixed = results ? results.holidays.filter((h) => h.type === 'fixed') : [];
  const movable = results ? results.holidays.filter((h) => h.type === 'movable') : [];

  return (
    <main id="main" className="container">
      <header>
        <h1>ባህረ ሐሳብ</h1>
        <p className="subtitle">የአጽዋማትና የበዓላት ማውጫ</p>
      </header>

      <section className="calculator-container">
        <div className="input-group">
          <input
            type="number"
            id="yearInput"
            placeholder="ዓመተ ምሕረት"
            min="1"
            max="9999"
            value={year}
            onChange={(e) => setYear(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCalculate();
            }}
          />
          <button id="calculateBtn" className="btn-calculate" onClick={handleCalculate}>
            አስላ
          </button>
        </div>

        <div className="year-indicator">
          የ <span id="currentYearDisplay">{year}</span> ዓ.ም በዓላትና አጽዋማት
        </div>

        <div id="resultsContainer">
          {results && (
            <>
              <div className="evangelist-info" style={{ gridColumn: '1 / -1' }}>
                የአመቱ ወንጌላዊ፡ <strong>{results.evangelist}</strong>
              </div>

              {/* Fixed Holidays */}
              <div className="holiday-section">
                <h3 className="section-title-alt">ቋሚ በዓላት (Fixed)</h3>
                <div className="results-grid">
                  {fixed.map((h, i) => (
                    <div key={i} className="holiday-card fixed" style={{ animationDelay: `${i * 0.05}s` }}>
                      <div className="holiday-name">{h.name}</div>
                      <div className="holiday-date">{h.date}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Movable Holidays */}
              <div className="holiday-section">
                <h3 className="section-title-alt">ተንቀሳቃሽ በዓላትና አጽዋማት (Movable)</h3>
                <div className="results-grid">
                  {movable.map((h, i) => (
                    <div key={i} className="holiday-card movable" style={{ animationDelay: `${i * 0.05}s` }}>
                      <div className="holiday-name">{h.name}</div>
                      <div className="holiday-date">{h.date}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
