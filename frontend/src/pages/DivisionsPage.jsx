import { useEffect, useState } from 'react';
import { loadSampleDivisions } from '../data/divisions';
import './DivisionsPage.css';

const byOrder = (a, b) => a.sortOrder - b.sortOrder;
const displayName = (name) => name.replace(/ \([^)]*\)$/, '');
const summaryFallback = 'የክፍሉ አጭር መግለጫ በቅርቡ ይታከላል።';
const detailsFallback = 'የክፍሉ ዝርዝር መግለጫ፣ አገልግሎቶቹና እንቅስቃሴዎቹ በቅርቡ ይታከላሉ።';
const childFallback = 'የንኡስ ክፍሉ መግለጫ በቅርቡ ይታከላል።';

export default function DivisionsPage({ loadDivisions = loadSampleDivisions }) {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setStatus('loading');
      try {
        const result = await loadDivisions();
        if (!cancelled) {
          setItems(result);
          setStatus('ready');
        }
      } catch {
        if (!cancelled) setStatus('error');
      }
    }
    load();
    return () => { cancelled = true; };
  }, [loadDivisions, attempt]);

  const roots = items.filter((item) => item.parentId == null).sort(byOrder);
  const children = new Map();
  for (const item of items) {
    if (item.parentId != null) {
      if (!children.has(item.parentId)) children.set(item.parentId, []);
      children.get(item.parentId).push(item);
    }
  }

  return (
    <main id="main" className="divisions-page">
      <header className="divisions-heading">
        <h1 lang="am">የአገልግሎት ክፍላት</h1>
        <p lang="am">እያንዳንዱን ክፍልና ንኡሳን ክፍላቱን ይወቁ</p>
      </header>
      <div className="divisions-content">
        {status === 'loading' && <p role="status">Loading divisions…</p>}
        {status === 'error' && (
          <div role="alert">
            <p>Divisions could not be loaded.</p>
            <button type="button" onClick={() => setAttempt((value) => value + 1)}>Try again</button>
          </div>
        )}
        {status === 'ready' && roots.length === 0 && <p>No divisions are available yet.</p>}
        {status === 'ready' && roots.length > 0 && (
          <div className="divisions-grid">
            {roots.map((division) => {
              const subDivisions = [...(children.get(division.id) || [])].sort(byOrder);
              return (
                <article className="division-card" key={division.id}>
                  <h2>{displayName(division.name)}</h2>
                  <p>{division.summary || summaryFallback}</p>
                  {subDivisions.length > 0 && (
                    <ul aria-label={division.name + ' sub-divisions'}>
                      {subDivisions.map((child) => (
                        <li key={child.id}>
                          <details className="division-child">
                            <summary>{displayName(child.name)}<span aria-hidden="true">›</span></summary>
                            <p>{child.details || child.summary || childFallback}</p>
                          </details>
                        </li>
                      ))}
                    </ul>
                  )}
                  <details className="division-more">
                    <summary lang="am"><svg className="division-more-arrow" aria-hidden="true" viewBox="0 0 12 12" width="12" height="12"><path d="M3 1 L10 6 L3 11 Z" fill="currentColor" /></svg>ተጨማሪ ያንብቡ</summary>
                    <p>{division.details || detailsFallback}</p>
                  </details>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
